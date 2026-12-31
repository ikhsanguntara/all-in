"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import {
  createSession,
  resolvePostLoginRedirect,
  revokeCurrentSession,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import { loginSchema } from "@/lib/validators/auth";

export interface LoginActionState {
  error: string | null;
  fieldErrors?: Record<string, string[]>;
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Mohon periksa kembali email dan password Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let redirectTarget = "/dashboard";

  try {
    const db = getDb();
    const user = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      return { error: "Email atau password salah." };
    }

    if (!user.isActive) {
      return {
        error: "Akun Anda sedang dinonaktifkan. Hubungi Owner.",
      };
    }

    const passwordValid = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!passwordValid) {
      return { error: "Email atau password salah." };
    }

    await createSession(user.id);
    redirectTarget = await resolvePostLoginRedirect({
      id: user.id,
      role: user.role,
    });
  } catch (error) {
    console.error("[auth] Gagal memproses login:", error);
    return {
      error: "Terjadi gangguan pada server saat login. Silakan coba lagi.",
    };
  }

  redirect(redirectTarget);
}

export async function logoutAction(): Promise<void> {
  try {
    await revokeCurrentSession();
  } catch (error) {
    console.error("[auth] Gagal mencabut session saat logout:", error);
  }
  redirect("/login");
}
