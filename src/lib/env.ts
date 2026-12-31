import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL wajib diisi"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET wajib diisi minimal 32 karakter"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  UPLOAD_DIR: z.string().min(1, "UPLOAD_DIR wajib diisi"),
  ENABLE_DEV_QUICK_LOGIN: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((value) => value === "true"),
  DEV_QUICK_LOGIN_ACCOUNTS: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Memvalidasi seluruh environment variable server secara fail-fast menggunakan Zod.
 * Tidak ada fallback dummy: jika ada env yang hilang/invalid, aplikasi langsung melempar error jelas.
 */
export function getEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    UPLOAD_DIR: process.env.UPLOAD_DIR,
    ENABLE_DEV_QUICK_LOGIN: process.env.ENABLE_DEV_QUICK_LOGIN,
    DEV_QUICK_LOGIN_ACCOUNTS: process.env.DEV_QUICK_LOGIN_ACCOUNTS,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Konfigurasi environment server tidak valid:\n${details}`
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Reset cache env (hanya untuk kebutuhan pengujian).
 */
export function resetEnvCache(): void {
  cachedEnv = null;
}
