import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    await db.$queryRaw`SELECT 1`;

    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[health] Database healthcheck gagal:", error);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message: "Koneksi database gagal atau konfigurasi server belum valid.",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
