"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, Save } from "lucide-react";
import { updateDefaultPasswordSettingAction } from "@/app/actions/settings";

interface AppSettingsFormProps {
  initialDefaultPassword: string;
}

export function AppSettingsForm({
  initialDefaultPassword,
}: AppSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [password, setPassword] = useState(initialDefaultPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await updateDefaultPasswordSettingAction({
        defaultUserPassword: password,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menyimpan pengaturan.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message:
          "Password default user baru berhasil disimpan. Pembuatan user baru di menu User & Role akan otomatis menggunakan password ini.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
    >
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-amber-400" />
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Password Default User Baru
          </h2>
          <p className="text-xs text-zinc-400">
            Dipakai otomatis saat menambah pengguna baru di menu User & Role
            jika kolom password dikosongkan.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isPending}
            placeholder="Minimal 8 karakter"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-3 pr-10 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Simpan Password Default
        </button>
      </div>
    </form>
  );
}
