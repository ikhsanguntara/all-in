"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import {
  createProjectAction,
  updateProjectAction,
} from "@/app/actions/projects";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  WORK_SHIFTS,
  WORK_SHIFT_LABELS,
  type ProjectStatus,
  type WorkShift,
} from "@/lib/constants";

export interface ProjectFormInitialData {
  id: string;
  name: string;
  mallName: string;
  unitCode: string;
  location: string;
  client: string;
  contractor: string;
  category: string;
  projectType: string;
  workShift: WorkShift;
  startDate: string;
  endDate: string;
  targetOpeningDate: string;
  retentionEndDate: string;
  status: ProjectStatus;
  requireReviewBeforeDone: boolean;
  requirePhotoPerDeliveryItem: boolean;
  requireAfterPhotoToComplete: boolean;
}

export interface SupervisorOption {
  id: string;
  name: string;
  email: string;
}

interface ProjectFormProps {
  mode: "create" | "edit";
  initialData?: ProjectFormInitialData;
  supervisorOptions?: SupervisorOption[];
  categoryOptions?: string[];
  projectTypeOptions?: string[];
}

export function ProjectForm({
  mode,
  initialData,
  supervisorOptions = [],
  categoryOptions = [],
  projectTypeOptions = [],
}: ProjectFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [name, setName] = useState(initialData?.name ?? "");
  const [mallName, setMallName] = useState(initialData?.mallName ?? "");
  const [unitCode, setUnitCode] = useState(initialData?.unitCode ?? "");
  const [location, setLocation] = useState(initialData?.location ?? "");
  const [client, setClient] = useState(initialData?.client ?? "");
  const [contractor, setContractor] = useState(
    initialData?.contractor ?? "All Interior"
  );
  const [category, setCategory] = useState(
    initialData?.category ?? "Retail Mall Fit-Out"
  );
  const [projectType, setProjectType] = useState(
    initialData?.projectType ?? "New Store"
  );
  const [workShift, setWorkShift] = useState<WorkShift>(
    initialData?.workShift ?? "NIGHT"
  );
  const [startDate, setStartDate] = useState(initialData?.startDate ?? "");
  const [endDate, setEndDate] = useState(initialData?.endDate ?? "");
  const [targetOpeningDate, setTargetOpeningDate] = useState(
    initialData?.targetOpeningDate ?? ""
  );
  const [retentionEndDate, setRetentionEndDate] = useState(
    initialData?.retentionEndDate ?? ""
  );
  const [status, setStatus] = useState<ProjectStatus>(
    initialData?.status ?? "ACTIVE"
  );
  const [requireReviewBeforeDone, setRequireReviewBeforeDone] = useState(
    initialData?.requireReviewBeforeDone ?? true
  );
  const [requirePhotoPerDeliveryItem, setRequirePhotoPerDeliveryItem] =
    useState(initialData?.requirePhotoPerDeliveryItem ?? true);
  const [requireAfterPhotoToComplete, setRequireAfterPhotoToComplete] =
    useState(initialData?.requireAfterPhotoToComplete ?? true);
  const [selectedSupervisors, setSelectedSupervisors] = useState<string[]>([]);

  function toggleSupervisor(userId: string) {
    setSelectedSupervisors((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const payload = {
      ...(mode === "edit" && initialData ? { id: initialData.id } : {}),
      name,
      mallName,
      unitCode,
      location,
      client,
      contractor,
      category,
      projectType,
      workShift,
      startDate,
      endDate,
      targetOpeningDate: targetOpeningDate || null,
      retentionEndDate: retentionEndDate || null,
      status,
      requireReviewBeforeDone,
      requirePhotoPerDeliveryItem,
      requireAfterPhotoToComplete,
      ...(mode === "create" ? { memberUserIds: selectedSupervisors } : {}),
    };

    startTransition(async () => {
      if (mode === "create") {
        const res = await createProjectAction(payload);
        if (!res.success || !res.data) {
          setError(res.error ?? "Gagal membuat proyek.");
          return;
        }
        router.push(`/projects/${res.data.id}`);
        router.refresh();
      } else {
        const res = await updateProjectAction(payload);
        if (!res.success) {
          setError(res.error ?? "Gagal memperbarui proyek.");
          return;
        }
        setSuccessMsg("Pengaturan proyek berhasil disimpan.");
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
        >
          {successMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label className="block text-xs font-medium text-zinc-300">
            Nama Proyek
          </label>
          <input
            type="text"
            required
            minLength={3}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isPending}
            placeholder="Mis. Charles & Keith — Grand Indonesia"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Nama Mall
          </label>
          <input
            type="text"
            required
            value={mallName}
            onChange={(e) => setMallName(e.target.value)}
            disabled={isPending}
            placeholder="Mis. Grand Indonesia"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Kode Unit
          </label>
          <input
            type="text"
            required
            value={unitCode}
            onChange={(e) => setUnitCode(e.target.value)}
            disabled={isPending}
            placeholder="Mis. UG-12A"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Lokasi / Kota
          </label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isPending}
            placeholder="Mis. Jakarta Pusat"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Klien / Brand
          </label>
          <input
            type="text"
            required
            value={client}
            onChange={(e) => setClient(e.target.value)}
            disabled={isPending}
            placeholder="Mis. Charles & Keith"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Kontraktor
          </label>
          <input
            type="text"
            required
            value={contractor}
            onChange={(e) => setContractor(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Kategori
          </label>
          {categoryOptions.length > 0 ? (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            >
              {!categoryOptions.includes(category) && category && (
                <option value={category}>{category}</option>
              )}
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Tipe Proyek
          </label>
          {projectTypeOptions.length > 0 ? (
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            >
              {!projectTypeOptions.includes(projectType) && projectType && (
                <option value={projectType}>{projectType}</option>
              )}
              {projectTypeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              disabled={isPending}
              placeholder="New Store / Renovasi"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Shift Kerja Mall
          </label>
          <select
            value={workShift}
            onChange={(e) => setWorkShift(e.target.value as WorkShift)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {WORK_SHIFTS.map((shift) => (
              <option key={shift} value={shift}>
                {WORK_SHIFT_LABELS[shift]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Status Proyek
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {PROJECT_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Tanggal Mulai
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Tanggal Selesai
          </label>
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Target Opening Mall (Opsional)
          </label>
          <input
            type="date"
            value={targetOpeningDate}
            onChange={(e) => setTargetOpeningDate(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Akhir Masa Retensi (Opsional)
          </label>
          <input
            type="date"
            value={retentionEndDate}
            onChange={(e) => setRetentionEndDate(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Aturan Proyek */}
      <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <p className="text-xs font-semibold text-zinc-200">
          Aturan Kontrol Kualitas & Bukti Foto
        </p>
        <label className="flex items-center gap-2.5 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={requireReviewBeforeDone}
            onChange={(e) => setRequireReviewBeforeDone(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-amber-500"
          />
          Wajib review Owner sebelum status tugas menjadi Done
        </label>
        <label className="flex items-center gap-2.5 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={requirePhotoPerDeliveryItem}
            onChange={(e) => setRequirePhotoPerDeliveryItem(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-amber-500"
          />
          Wajib foto bukti penerimaan per item barang surat jalan
        </label>
        <label className="flex items-center gap-2.5 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={requireAfterPhotoToComplete}
            onChange={(e) => setRequireAfterPhotoToComplete(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-amber-500"
          />
          Wajib foto AFTER saat progres tugas mencapai 100%
        </label>
      </div>

      {mode === "create" && supervisorOptions.length > 0 && (
        <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
          <p className="text-xs font-semibold text-zinc-200">
            Tugaskan Supervisor Lapangan (Opsional)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {supervisorOptions.map((sup) => (
              <label
                key={sup.id}
                className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-200"
              >
                <input
                  type="checkbox"
                  checked={selectedSupervisors.includes(sup.id)}
                  onChange={() => toggleSupervisor(sup.id)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-amber-500"
                />
                <span className="truncate">
                  {sup.name}{" "}
                  <span className="text-xs text-zinc-400">({sup.email})</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {mode === "create" ? "Buat Proyek & Generate Minggu" : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
