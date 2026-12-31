import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { AuthError, requireAuth, requireProjectAccess } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;

    const db = getDb();
    const attachment = await db.attachment.findUnique({
      where: { id },
      select: {
        id: true,
        projectId: true,
        storagePath: true,
        mimeType: true,
        originalName: true,
      },
    });

    if (!attachment) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 404 }
      );
    }

    await requireProjectAccess(session, attachment.projectId);

    const env = getEnv();
    const uploadRoot = path.resolve(env.UPLOAD_DIR);
    const absolutePath = path.resolve(uploadRoot, attachment.storagePath);

    if (!absolutePath.startsWith(uploadRoot + path.sep)) {
      return NextResponse.json(
        { error: "Akses file tidak valid." },
        { status: 403 }
      );
    }

    const fileBuffer = await fs.readFile(absolutePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType || "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
        "Content-Disposition": `inline; filename="${encodeURIComponent(attachment.originalName)}"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    const nodeErr = error as NodeJS.ErrnoException;
    if (nodeErr?.code === "ENOENT") {
      return NextResponse.json(
        { error: "Berkas fisik tidak ditemukan di penyimpanan." },
        { status: 404 }
      );
    }
    console.error("[files] Gagal membaca file:", error);
    return NextResponse.json(
      { error: "Gagal memuat file." },
      { status: 500 }
    );
  }
}
