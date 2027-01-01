import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AuthError,
  requireAuth,
  requireProjectAccess,
  requireRole,
} from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  projectId: z.string().trim().min(1).optional(),
  entityType: z.string().trim().min(1).optional(),
  action: z.string().trim().min(1).optional(),
  userId: z.string().trim().min(1).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);

    const parsed = querySchema.safeParse({
      projectId: searchParams.get("projectId") || undefined,
      entityType: searchParams.get("entityType") || undefined,
      action: searchParams.get("action") || undefined,
      userId: searchParams.get("userId") || undefined,
      q: searchParams.get("q") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter filter log aktivitas tidak valid." },
        { status: 400 }
      );
    }

    const { projectId, entityType, action, userId, q, page, limit } =
      parsed.data;

    if (projectId) {
      await requireProjectAccess(session, projectId);
    } else {
      requireRole(session, ADMIN_ROLES);
    }

    const db = getDb();
    const where = {
      ...(projectId ? { projectId } : {}),
      ...(entityType ? { entityType } : {}),
      ...(action ? { action } : {}),
      ...(userId ? { userId } : {}),
      ...(q
        ? {
            OR: [
              { entityId: { contains: q, mode: "insensitive" as const } },
              { entityType: { contains: q, mode: "insensitive" as const } },
              { action: { contains: q, mode: "insensitive" as const } },
              {
                user: {
                  name: { contains: q, mode: "insensitive" as const },
                },
              },
              {
                user: {
                  email: { contains: q, mode: "insensitive" as const },
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      db.auditLog.count({ where }),
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          projectId: true,
          entityType: true,
          entityId: true,
          action: true,
          oldValue: true,
          newValue: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          project: {
            select: {
              id: true,
              unitCode: true,
              name: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[audit-logs] Gagal mengambil log aktivitas:", error);
    return NextResponse.json(
      { error: "Gagal memuat log aktivitas dari server." },
      { status: 500 }
    );
  }
}
