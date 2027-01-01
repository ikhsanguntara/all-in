"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { changeOwnPasswordAction } from "@/app/actions/auth";
import { Modal } from "@/components/shared/Modal";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  userEmail: string;
}

export function ChangePasswordModal({
  open,
  onClose,
  userEmail,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resetForm() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setError(null);
    setFieldErrors({});
    setSuccessMsg(null);
  }

  function handleClose() {
    if (isPending) return;
    resetForm();
    onClose();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!res.success) {
        setError(res.error ?? "Gagal mengubah password.");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      setSuccessMsg(res.message ?? "Password berhasil diubah.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    });
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Reset Password Mandiri"
      subtitle={`Akun: ${userEmail}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="self-current-password"
            className="block text-xs font-medium text-zinc-700"
          >
            Password Saat Ini
          </label>
          <div className="relative">
            <input
              id="self-current-password"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={isPending}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan password saat ini"
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none disabled:bg-zinc-100"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showCurrent ? "Sembunyikan password" : "Lihat password"}
              onClick={() => setShowCurrent((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
            >
              {showCurrent ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.currentPassword?.[0] && (
            <p className="text-xs text-red-600">
              {fieldErrors.currentPassword[0]}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="self-new-password"
            className="block text-xs font-medium text-zinc-700"
          >
            Password Baru (Minimal 8 Karakter)
          </label>
          <div className="relative">
            <input
              id="self-new-password"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              disabled={isPending}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none disabled:bg-zinc-100"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showNew ? "Sembunyikan password" : "Lihat password"}
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
            >
              {showNew ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.newPassword?.[0] && (
            <p className="text-xs text-red-600">{fieldErrors.newPassword[0]}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="self-confirm-password"
            className="block text-xs font-medium text-zinc-700"
          >
            Konfirmasi Password Baru
          </label>
          <div className="relative">
            <input
              id="self-confirm-password"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              disabled={isPending}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none disabled:bg-zinc-100"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showConfirm ? "Sembunyikan password" : "Lihat password"}
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword?.[0] && (
            <p className="text-xs text-red-600">
              {fieldErrors.confirmPassword[0]}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
          >
            Tutup
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5" />
                Simpan Password Baru
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
