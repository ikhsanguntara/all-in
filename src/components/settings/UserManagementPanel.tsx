"use client";

import { useState, useTransition } from "react";
import {
  KeyRound,
  Loader2,
  Plus,
  Power,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import {
  createUserAction,
  resetUserPasswordAction,
  toggleUserStatusAction,
  updateUserAction,
} from "@/app/actions/users";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  USER_ROLES,
  USER_ROLE_LABELS,
  type UserRole,
} from "@/lib/constants";
import { formatDateTimeId } from "@/lib/formatters";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  activeSessionCount: number;
}

interface UserManagementPanelProps {
  currentUserId: string;
  users: UserRow[];
  hasDefaultPassword: boolean;
}

export function UserManagementPanel({
  currentUserId,
  users,
  hasDefaultPassword,
}: UserManagementPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState<UserRole>("SUPERVISOR");

  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("SUPERVISOR");
  const [editIsActive, setEditIsActive] = useState(true);

  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  function openEditModal(user: UserRow) {
    setEditingUser(user);
    setEditName(user.name);
    setEditRole(user.role);
    setEditIsActive(user.isActive);
    setFeedback(null);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createUserAction({
        name: createName,
        email: createEmail,
        password: createPassword,
        role: createRole,
        isActive: true,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah pengguna.",
        });
        return;
      }

      setCreateName("");
      setCreateEmail("");
      setCreatePassword("");
      setCreateRole("SUPERVISOR");
      setShowCreateForm(false);
      setFeedback({
        type: "success",
        message: "Pengguna baru berhasil ditambahkan.",
      });
    });
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await updateUserAction({
        id: editingUser.id,
        name: editName,
        role: editRole,
        isActive: editIsActive,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui pengguna.",
        });
        return;
      }

      setEditingUser(null);
      setFeedback({
        type: "success",
        message: "Data pengguna berhasil diperbarui.",
      });
    });
  }

  function handleToggleStatus(user: UserRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleUserStatusAction({
        id: user.id,
        isActive: !user.isActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengubah status pengguna.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: user.isActive
          ? `Akun ${user.name} dinonaktifkan dan seluruh sesinya dicabut.`
          : `Akun ${user.name} diaktifkan kembali.`,
      });
    });
  }

  function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await resetUserPasswordAction({
        id: resetTarget.id,
        newPassword,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mereset password.",
        });
        return;
      }

      const name = resetTarget.name;
      setResetTarget(null);
      setNewPassword("");
      setFeedback({
        type: "success",
        message: `Password ${name} berhasil direset dan seluruh sesi lamanya dicabut.`,
      });
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Manajemen Pengguna & Role
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola akun Owner, Gudang, dan Supervisor lapangan. Menonaktifkan
            akun langsung mencabut seluruh sesi aktif.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm(true);
            setFeedback(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-900"
        >
          <Plus className="h-4 w-4" />
          Tambah Pengguna
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <Modal
        open={showCreateForm}
        onClose={() => {
          setShowCreateForm(false);
          setFeedback(null);
        }}
        title="Buat Akun Pengguna Baru"
        subtitle="Pilih role dan masukkan password sementara (minimal 8 karakter)."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                disabled={isPending}
                placeholder="Mis. Budi Santoso"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Email
              </label>
              <input
                type="email"
                required
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                disabled={isPending}
                placeholder="budi@allinterior.local"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                {hasDefaultPassword ? "Password (Opsional)" : "Password Sementara"}
              </label>
              <input
                type="password"
                required={!hasDefaultPassword}
                minLength={hasDefaultPassword ? undefined : 8}
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                disabled={isPending}
                placeholder="Minimal 8 karakter"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
              {hasDefaultPassword && (
                <p className="text-[11px] text-zinc-500">
                  Kosongkan untuk memakai password default Settings.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Role
              </label>
              <select
                value={createRole}
                onChange={(e) => setCreateRole(e.target.value as UserRole)}
                disabled={isPending}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {USER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {USER_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              disabled={isPending}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Akun
            </button>
          </div>
        </form>
      </Modal>

      {users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 p-8 text-center">
          <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            Belum ada pengguna terdaftar
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Klik Tambah Pengguna untuk membuat akun baru.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
              <tr>
                <th className="w-12 px-4 py-3 text-center font-medium">No</th>
                <th className="px-4 py-3 font-medium">Nama & Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Sesi Aktif</th>
                <th className="px-4 py-3 font-medium">Dibuat</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {paginateItems(users, page, pageSize).map((user, idx) => {
                const isSelf = user.id === currentUserId;
                return (
                  <tr key={user.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-center text-xs text-zinc-500">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">
                        {user.name}{" "}
                        {isSelf && (
                          <span className="ml-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-700">
                            Anda
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-500">{user.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-800">
                        {USER_ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      {user.activeSessionCount} sesi
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {formatDateTimeId(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          disabled={isPending}
                          title="Edit Pengguna"
                          className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        >
                          <UserCog className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(user);
                            setNewPassword("");
                            setFeedback(null);
                          }}
                          disabled={isPending}
                          title="Reset Password"
                          className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            disabled={isPending}
                            title={
                              user.isActive
                                ? "Nonaktifkan Akun"
                                : "Aktifkan Akun"
                            }
                            className={`rounded-md border p-1.5 disabled:opacity-50 ${
                              user.isActive
                                ? "border-red-300 text-red-600 hover:bg-red-50"
                                : "border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10"
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination
            totalItems={users.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      )}

      {/* Modal Edit User */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Edit Pengguna</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Nama
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  disabled={editingUser.id === currentUserId}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 disabled:opacity-60"
                >
                  {USER_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {USER_ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-800">
                <input
                  type="checkbox"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  disabled={editingUser.id === currentUserId}
                  className="h-4 w-4 rounded border-zinc-300 bg-zinc-100"
                />
                Akun Aktif
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Reset Password — {resetTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Password Baru (minimal 8 karakter)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan password sementara baru"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Reset Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
