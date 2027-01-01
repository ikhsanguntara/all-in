"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  HardHat,
  Loader2,
  Plus,
  Power,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  deleteProjectAction,
  removeProjectMemberAction,
  upsertProjectMemberAction,
} from "@/app/actions/projects";
import {
  createWorkerAction,
  toggleWorkerStatusAction,
} from "@/app/actions/workers";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_ROLE_LABELS,
  type ProjectMemberRole,
} from "@/lib/constants";

export interface ProjectMemberRow {
  id: string;
  userId: string;
  name: string;
  email: string;
  userRole: string;
  projectRole: ProjectMemberRole;
}

export interface ProjectWorkerRow {
  id: string;
  name: string;
  phone: string | null;
  specialty: string;
  isActive: boolean;
}

interface AssignableUserOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface ProjectSettingsPanelProps {
  projectId: string;
  projectName: string;
  members: ProjectMemberRow[];
  assignableUsers: AssignableUserOption[];
  workers: ProjectWorkerRow[];
  specialtyOptions?: string[];
}

export function ProjectSettingsPanel({
  projectId,
  projectName,
  members,
  assignableUsers,
  workers,
  specialtyOptions = [],
}: ProjectSettingsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showMemberModal, setShowMemberModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(
    assignableUsers[0]?.id ?? ""
  );
  const [selectedRole, setSelectedRole] =
    useState<ProjectMemberRole>("SUPERVISOR");

  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [workerName, setWorkerName] = useState("");
  const [workerPhone, setWorkerPhone] = useState("");
  const [workerSpecialty, setWorkerSpecialty] = useState(
    specialtyOptions[0] ?? ""
  );
  const [memberPage, setMemberPage] = useState(1);
  const [memberPageSize, setMemberPageSize] = useState(10);
  const [workerPage, setWorkerPage] = useState(1);
  const [workerPageSize, setWorkerPageSize] = useState(10);

  const [confirmDeleteName, setConfirmDeleteName] = useState("");

  function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await upsertProjectMemberAction({
        projectId,
        userId: selectedUserId,
        projectRole: selectedRole,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambahkan anggota proyek.",
        });
        return;
      }
      setShowMemberModal(false);
      setFeedback({
        type: "success",
        message: "Anggota proyek berhasil disimpan.",
      });
    });
  }

  function handleRemoveMember(memberId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await removeProjectMemberAction({ projectId, memberId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus anggota proyek.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: "Anggota proyek berhasil dihapus.",
      });
    });
  }

  function handleAddWorker(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createWorkerAction({
        projectId,
        name: workerName,
        phone: workerPhone || null,
        specialty: workerSpecialty,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambahkan tukang.",
        });
        return;
      }
      setWorkerName("");
      setWorkerPhone("");
      setWorkerSpecialty("");
      setShowWorkerModal(false);
      setFeedback({
        type: "success",
        message: "Data tukang berhasil ditambahkan.",
      });
    });
  }

  function handleToggleWorker(worker: ProjectWorkerRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleWorkerStatusAction({
        id: worker.id,
        projectId,
        isActive: !worker.isActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengubah status tukang.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Status tukang ${worker.name} diperbarui.`,
      });
    });
  }

  function handleDeleteProject(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteProjectAction({
        projectId,
        confirmName: confirmDeleteName,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus proyek.",
        });
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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

      {/* Anggota Proyek */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-zinc-900" />
            <h2 className="text-sm font-semibold">
              Anggota Proyek (Akses Supervisor / Mandor)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowMemberModal(true)}
            disabled={assignableUsers.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Tugaskan Anggota
          </button>
        </div>

        <Modal
          open={showMemberModal}
          onClose={() => {
            setShowMemberModal(false);
            setFeedback(null);
          }}
          title="Tugaskan Anggota Proyek"
        >
          <form onSubmit={handleAddMember} className="space-y-4">
            {feedback?.type === "error" && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {feedback.message}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Pengguna
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={isPending || assignableUsers.length === 0}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              >
                {assignableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email}) — {u.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Role di Proyek
              </label>
              <select
                value={selectedRole}
                onChange={(e) =>
                  setSelectedRole(e.target.value as ProjectMemberRole)
                }
                disabled={isPending}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              >
                {PROJECT_MEMBER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {PROJECT_MEMBER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending || !selectedUserId}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Simpan
              </button>
            </div>
          </form>
        </Modal>

        {members.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Belum ada anggota proyek yang ditugaskan.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
            <div className="divide-y divide-zinc-200">
              {paginateItems(members, memberPage, memberPageSize).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{m.name}</p>
                    <p className="text-xs text-zinc-500">
                      {m.email} · {PROJECT_MEMBER_ROLE_LABELS[m.projectRole]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(m.id)}
                    disabled={isPending}
                    className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    title="Hapus dari proyek"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <Pagination
              totalItems={members.length}
              page={memberPage}
              pageSize={memberPageSize}
              onPageChange={setMemberPage}
              onPageSizeChange={setMemberPageSize}
            />
          </div>
        )}
      </section>

      {/* Master Tukang Proyek */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardHat className="h-4 w-4 text-zinc-900" />
            <h2 className="text-sm font-semibold">Daftar Tukang Proyek</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowWorkerModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tukang
          </button>
        </div>

        <Modal
          open={showWorkerModal}
          onClose={() => {
            setShowWorkerModal(false);
            setFeedback(null);
          }}
          title="Tambah Tukang Proyek"
        >
          <form onSubmit={handleAddWorker} className="space-y-3">
            {feedback?.type === "error" && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {feedback.message}
              </div>
            )}
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Tukang
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                placeholder="Nama tukang"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                No. HP (Opsional)
              </label>
              <input
                type="text"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                placeholder="0812..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Keahlian
              </label>
              {specialtyOptions.length > 0 ? (
                <select
                  value={workerSpecialty}
                  onChange={(e) => setWorkerSpecialty(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                >
                  {specialtyOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  minLength={2}
                  value={workerSpecialty}
                  onChange={(e) => setWorkerSpecialty(e.target.value)}
                  placeholder="Mis. Sipil, MEP, Furniture"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWorkerModal(false)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Simpan Tukang
              </button>
            </div>
          </form>
        </Modal>

        {workers.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Belum ada tukang terdaftar di proyek ini.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
            <div className="divide-y divide-zinc-200">
              {paginateItems(workers, workerPage, workerPageSize).map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-zinc-900">
                      {w.name}{" "}
                      <span
                        className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] ${
                          w.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {w.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-500">
                      {w.specialty}
                      {w.phone ? ` · ${w.phone}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleWorker(w)}
                    disabled={isPending}
                    className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100"
                    title={w.isActive ? "Nonaktifkan" : "Aktifkan"}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <Pagination
              totalItems={workers.length}
              page={workerPage}
              pageSize={workerPageSize}
              onPageChange={setWorkerPage}
              onPageSizeChange={setWorkerPageSize}
            />
          </div>
        )}
      </section>

      {/* Hapus Proyek */}
      <section className="rounded-xl border border-red-200 bg-red-50 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-red-600">
          Zona Berbahaya — Hapus Proyek Permanen
        </h2>
        <p className="text-xs text-zinc-500">
          Ketik persis nama proyek{" "}
          <span className="font-semibold text-zinc-800">{projectName}</span>{" "}
          untuk menghapus seluruh data proyek ini secara permanen.
        </p>
        <form
          onSubmit={handleDeleteProject}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={confirmDeleteName}
            onChange={(e) => setConfirmDeleteName(e.target.value)}
            placeholder={projectName}
            className="flex-1 rounded-lg border border-red-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
          />
          <button
            type="submit"
            disabled={isPending || confirmDeleteName !== projectName}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-40"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Hapus Proyek
          </button>
        </form>
      </section>
    </div>
  );
}
