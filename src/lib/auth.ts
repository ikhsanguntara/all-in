import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ProjectMemberRole } from "@prisma/client";
import { SESSION_COOKIE_NAME, type UserRole } from "./constants";
import { getDb } from "./db";
import { getEnv } from "./env";

const SESSION_TTL_DAYS = 7;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface SessionContext {
  sessionId: string;
  user: SessionUser;
}

export class AuthError extends Error {
  public readonly statusCode: 401 | 403 | 404;

  constructor(statusCode: 401 | 403 | 404, message: string) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}

export function hashSessionToken(rawToken: string): string {
  const { SESSION_SECRET } = getEnv();
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(rawToken)
    .digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const env = getEnv();
  const db = getDb();

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await db.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.COOKIE_SECURE,
    path: "/",
    expires: expiresAt,
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const db = getDb();
    const tokenHash = hashSessionToken(rawToken);
    await db.session.deleteMany({
      where: { tokenHash },
    });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  const db = getDb();
  await db.session.deleteMany({
    where: { userId },
  });
}

/**
 * Mengambil session aktif dari cookie opaque + tabel `sessions` di PostgreSQL.
 * Mengembalikan null jika cookie tidak ada, token tidak valid, kedaluwarsa, atau user nonaktif.
 */
export async function getSession(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken) {
    return null;
  }

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);

  const session = await db.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date() || !session.user.isActive) {
    await db.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }

  return {
    sessionId: session.id,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
      isActive: session.user.isActive,
    },
  };
}

/**
 * Untuk Server Actions & API Routes: melempar AuthError(401) jika belum login.
 */
export async function requireAuth(): Promise<SessionContext> {
  const session = await getSession();
  if (!session) {
    throw new AuthError(401, "Sesi tidak valid atau telah berakhir. Silakan login kembali.");
  }
  return session;
}

/**
 * Untuk Server Actions & API Routes: memvalidasi role pengguna.
 */
export function requireRole(
  session: SessionContext,
  allowedRoles: readonly UserRole[]
): void {
  if (!allowedRoles.includes(session.user.role)) {
    throw new AuthError(
      403,
      "Akses ditolak. Anda tidak memiliki izin untuk tindakan ini."
    );
  }
}

export interface ProjectAccessResult {
  project: {
    id: string;
    name: string;
    status: string;
  };
  membership: {
    id: string;
    projectRole: ProjectMemberRole;
  } | null;
}

/**
 * Memastikan user memiliki akses ke projectId tertentu.
 * OWNER dan WAREHOUSE dapat mengakses semua proyek yang ada.
 * SUPERVISOR wajib terdaftar pada tabel `project_members` untuk projectId tersebut.
 */
export async function requireProjectAccess(
  session: SessionContext,
  projectId: string
): Promise<ProjectAccessResult> {
  if (!projectId || typeof projectId !== "string") {
    throw new AuthError(403, "ID proyek wajib disertakan.");
  }

  const db = getDb();
  const project = await db.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      status: true,
    },
  });

  if (!project) {
    throw new AuthError(404, "Proyek tidak ditemukan.");
  }

  if (session.user.role !== "SUPERVISOR") {
    return { project, membership: null };
  }

  const membership = await db.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: session.user.id,
      },
    },
    select: {
      id: true,
      projectRole: true,
    },
  });

  if (!membership) {
    throw new AuthError(
      403,
      "Akses ditolak. Anda tidak ditugaskan pada proyek ini."
    );
  }

  return { project, membership };
}

/**
 * Untuk Server Component Pages: redirect ke /login jika belum login.
 */
export async function requirePageAuth(): Promise<SessionContext> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Untuk Server Component Pages: redirect ke /login jika belum login,
 * atau ke /forbidden jika role tidak diizinkan.
 */
export async function requirePageRole(
  allowedRoles: readonly UserRole[]
): Promise<SessionContext> {
  const session = await requirePageAuth();
  if (!allowedRoles.includes(session.user.role)) {
    redirect("/forbidden");
  }
  return session;
}

/**
 * Menentukan halaman tujuan setelah login berdasarkan role & jumlah proyek SUPERVISOR.
 */
export async function resolvePostLoginRedirect(
  user: Pick<SessionUser, "id" | "role">
): Promise<string> {
  if (user.role !== "SUPERVISOR") {
    return "/dashboard";
  }

  const db = getDb();
  const memberships = await db.projectMember.findMany({
    where: { userId: user.id },
    select: { projectId: true },
    take: 2,
  });

  if (memberships.length === 1) {
    return `/projects/${memberships[0].projectId}`;
  }

  return "/dashboard";
}
