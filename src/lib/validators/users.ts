import { z } from "zod";
import { USER_ROLES } from "@/lib/constants";

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid")
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .trim()
    .max(100, "Password maksimal 100 karakter")
    .optional()
    .default("")
    .refine((v) => v.length === 0 || v.length >= 8, {
      message: "Password minimal 8 karakter atau kosongkan untuk password default",
    }),
  role: z.enum(USER_ROLES, {
    message: "Role tidak valid",
  }),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  id: z.string().min(1, "ID user wajib diisi"),
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  role: z.enum(USER_ROLES, {
    message: "Role tidak valid",
  }),
  isActive: z.boolean(),
});

export const resetUserPasswordSchema = z.object({
  id: z.string().min(1, "ID user wajib diisi"),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter")
    .max(100, "Password maksimal 100 karakter"),
});

export const toggleUserStatusSchema = z.object({
  id: z.string().min(1, "ID user wajib diisi"),
  isActive: z.boolean(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ResetUserPasswordInput = z.infer<typeof resetUserPasswordSchema>;
