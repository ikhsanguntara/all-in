import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { z } from "zod";
import { AuthError, requireAuth, requireProjectAccess } from "@/lib/auth";
import {
  ALLOWED_IMAGE_FORMATS,
  ATTACHMENT_ENTITY_TYPES,
  ATTACHMENT_STAGES,
  MAX_IMAGE_DIMENSION_PX,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const uploadMetaSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  entityType: z.enum(ATTACHMENT_ENTITY_TYPES, {
    message: "entityType tidak valid",
  }),
  entityId: z.string().min(1, "entityId wajib diisi"),
  stage: z.enum(ATTACHMENT_STAGES, {
    message: "stage foto tidak valid",
  }),
  caption: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  isClientVisible: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
});

async function verifyEntityBelongsToProject(params: {
  projectId: string;
  entityType: (typeof ATTACHMENT_ENTITY_TYPES)[number];
  entityId: string;
}): Promise<boolean> {
  const db = getDb();
  const { projectId, entityType, entityId } = params;

  switch (entityType) {
    case "DELIVERY_DOC": {
      const delivery = await db.delivery.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(delivery);
    }
    case "DELIVERY_ITEM": {
      const item = await db.deliveryItem.findFirst({
        where: { id: entityId, delivery: { projectId } },
        select: { id: true },
      });
      return Boolean(item);
    }
    case "TASK_PROGRESS": {
      const task = await db.projectTask.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(task);
    }
    case "PERMIT_DOC": {
      const permit = await db.projectPermit.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(permit);
    }
    case "WORKSHOP_ITEM": {
      const item = await db.workshopItem.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(item);
    }
    case "SBO_ITEM": {
      const item = await db.projectSboItem.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(item);
    }
    case "MATERIAL_SPEC": {
      const item = await db.projectMaterialSpec.findFirst({
        where: { id: entityId, projectId },
        select: { id: true },
      });
      return Boolean(item);
    }
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const formData = await request.formData();

    const parsedMeta = uploadMetaSchema.safeParse({
      projectId: formData.get("projectId"),
      entityType: formData.get("entityType"),
      entityId: formData.get("entityId"),
      stage: formData.get("stage"),
      caption: formData.get("caption"),
      isClientVisible: formData.get("isClientVisible") ?? "false",
    });

    if (!parsedMeta.success) {
      return NextResponse.json(
        {
          error: "Metadata upload tidak valid.",
          details: parsedMeta.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const meta = parsedMeta.data;
    await requireProjectAccess(session, meta.projectId);

    const entityValid = await verifyEntityBelongsToProject({
      projectId: meta.projectId,
      entityType: meta.entityType,
      entityId: meta.entityId,
    });
    if (!entityValid) {
      return NextResponse.json(
        { error: "Entitas target tidak ditemukan pada proyek ini." },
        { status: 403 }
      );
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File foto wajib diunggah." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto maksimal 5 MB." },
        { status: 400 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    let imageMetadata;
    try {
      imageMetadata = await sharp(inputBuffer).metadata();
    } catch {
      return NextResponse.json(
        { error: "File bukan gambar yang valid." },
        { status: 400 }
      );
    }

    if (
      !imageMetadata.format ||
      !ALLOWED_IMAGE_FORMATS.includes(
        imageMetadata.format as (typeof ALLOWED_IMAGE_FORMATS)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Format foto hanya mendukung JPEG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    const outputBuffer = await sharp(inputBuffer)
      .rotate()
      .resize(MAX_IMAGE_DIMENSION_PX, MAX_IMAGE_DIMENSION_PX, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    const env = getEnv();
    const now = new Date();
    const monthDir = `${now.getUTCFullYear()}-${String(
      now.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    const folder =
      meta.entityType === "TASK_PROGRESS"
        ? "tasks"
        : meta.entityType === "PERMIT_DOC"
          ? "permits"
          : meta.entityType === "WORKSHOP_ITEM"
            ? "workshop"
            : meta.entityType === "MATERIAL_SPEC"
              ? "material-specs"
              : meta.entityType === "SBO_ITEM"
                ? "sbo"
                : "deliveries";

    const fileName = `${crypto.randomUUID()}.webp`;
    const relativePath = path.posix.join(
      "projects",
      meta.projectId,
      folder,
      monthDir,
      fileName
    );

    const uploadRoot = path.resolve(env.UPLOAD_DIR);
    const absolutePath = path.resolve(uploadRoot, relativePath);
    if (!absolutePath.startsWith(uploadRoot + path.sep)) {
      return NextResponse.json(
        { error: "Path penyimpanan tidak valid." },
        { status: 400 }
      );
    }

    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, outputBuffer);

    const db = getDb();
    let oldStoragePaths: string[] = [];
    const attachment = await db.$transaction(async (tx) => {
      if (meta.entityType === "MATERIAL_SPEC") {
        const prev = await tx.attachment.findMany({
          where: {
            projectId: meta.projectId,
            entityType: "MATERIAL_SPEC",
            entityId: meta.entityId,
          },
          select: { id: true, storagePath: true },
        });
        if (prev.length > 0) {
          oldStoragePaths = prev.map((p) => p.storagePath);
          await tx.attachment.deleteMany({
            where: { id: { in: prev.map((p) => p.id) } },
          });
        }
      }

      const created = await tx.attachment.create({
        data: {
          projectId: meta.projectId,
          entityType: meta.entityType,
          entityId: meta.entityId,
          stage: meta.stage,
          isClientVisible: meta.isClientVisible,
          storagePath: relativePath,
          originalName: file.name.slice(0, 200) || fileName,
          mimeType: "image/webp",
          sizeBytes: outputBuffer.length,
          caption: meta.caption,
          uploadedById: session.user.id,
        },
        select: {
          id: true,
          projectId: true,
          entityType: true,
          entityId: true,
          stage: true,
          isClientVisible: true,
          caption: true,
          sizeBytes: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId: meta.projectId,
          entityType: "ATTACHMENT",
          entityId: created.id,
          action: "UPLOAD",
          newValue: {
            entityType: created.entityType,
            entityId: created.entityId,
            stage: created.stage,
            sizeBytes: created.sizeBytes,
          },
          userId: session.user.id,
        },
      });

      return created;
    });

    for (const oldPath of oldStoragePaths) {
      const oldAbs = path.resolve(uploadRoot, oldPath);
      if (oldAbs.startsWith(uploadRoot + path.sep)) {
        await fs.unlink(oldAbs).catch(() => {});
      }
    }

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[uploads] Gagal mengunggah foto:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah foto ke server." },
      { status: 500 }
    );
  }
}
