import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const seedEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL wajib diisi"),
  OWNER_NAME: z.string().min(2, "OWNER_NAME wajib diisi minimal 2 karakter"),
  OWNER_EMAIL: z.string().email("OWNER_EMAIL harus berupa email valid"),
  OWNER_PASSWORD: z
    .string()
    .min(8, "OWNER_PASSWORD wajib diisi minimal 8 karakter"),
});

async function main() {
  const parsed = seedEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    OWNER_NAME: process.env.OWNER_NAME,
    OWNER_EMAIL: process.env.OWNER_EMAIL,
    OWNER_PASSWORD: process.env.OWNER_PASSWORD,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Environment untuk seed tidak valid:\n${details}`);
  }

  const { OWNER_NAME, OWNER_EMAIL, OWNER_PASSWORD } = parsed.data;
  const prisma = new PrismaClient();

  try {
    const existing = await prisma.user.findUnique({
      where: { email: OWNER_EMAIL },
      select: { id: true, email: true, role: true },
    });

    if (existing) {
      console.info(
        `[seed] Akun OWNER (${existing.email}) sudah terdaftar, dilewati.`
      );
      return;
    }

    const passwordHash = await bcrypt.hash(OWNER_PASSWORD, 12);
    const created = await prisma.user.create({
      data: {
        name: OWNER_NAME,
        email: OWNER_EMAIL,
        passwordHash,
        role: "OWNER",
        isActive: true,
      },
      select: { id: true, email: true, role: true },
    });

    console.info(
      `[seed] Akun OWNER awal berhasil dibuat: ${created.email} (${created.id})`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[seed] Gagal menjalankan seed:", err);
  process.exit(1);
});
