import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintDeliveryButton } from "@/components/materials/PrintDeliveryButton";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import {
  DELIVERY_ITEM_SOURCE_LABELS,
  DELIVERY_STATUS_LABELS,
  GATE_PASS_STATUS_LABELS,
  SUPPLY_BY_LABELS,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDateId, formatQty } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export default async function PrintDeliveryPage({
  params,
}: {
  params: Promise<{ projectId: string; deliveryId: string }>;
}) {
  const session = await requirePageAuth();
  const { projectId, deliveryId } = await params;

  try {
    await requireProjectAccess(session, projectId);
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.statusCode === 404) notFound();
      redirect("/forbidden");
    }
    throw error;
  }

  const db = getDb();
  const delivery = await db.delivery.findFirst({
    where: { id: deliveryId, projectId },
    include: {
      project: {
        select: {
          name: true,
          mallName: true,
          unitCode: true,
          client: true,
        },
      },
      createdBy: { select: { name: true } },
      items: {
        include: {
          material: { select: { sku: true, name: true, unit: true } },
        },
      },
    },
  });

  if (!delivery) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900 print:bg-white">
      <div className="mx-auto max-w-4xl p-6 print:max-w-none print:p-0">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-white px-4 py-3 shadow-xs print:hidden">
          <Link
            href={`/projects/${projectId}/materials`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Material & Pengiriman
          </Link>
          <PrintDeliveryButton />
        </div>

        <article className="rounded-xl border border-zinc-300 bg-white p-8 shadow-sm print:rounded-none print:border-0 print:p-6 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-zinc-900 pb-4">
            <div>
              <p className="text-xs font-bold tracking-wider uppercase text-zinc-600">
                All Interior Ops — Retail Mall Fit-Out
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-950">
                SURAT JALAN PENGIRIMAN BARANG
              </h1>
              <p className="mt-0.5 text-xs text-zinc-600">
                Checklist Muat Gudang & Penerimaan Lapangan
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-lg font-bold text-zinc-950">
                {delivery.deliveryCode}
              </p>
              <p className="text-xs font-medium text-zinc-700">
                Status: {DELIVERY_STATUS_LABELS[delivery.status]}
              </p>
              <p className="text-xs text-zinc-600">
                Tgl Jadwal: {formatDateId(delivery.scheduledDate)}
              </p>
            </div>
          </header>

          <section className="mt-4 grid grid-cols-2 gap-4 rounded-lg border border-zinc-300 bg-zinc-50 p-4 text-xs">
            <div className="space-y-1">
              <p>
                <span className="font-semibold">Proyek:</span>{" "}
                {delivery.project.name}
              </p>
              <p>
                <span className="font-semibold">Mall / Unit:</span>{" "}
                {delivery.project.mallName} — Unit {delivery.project.unitCode}
              </p>
              <p>
                <span className="font-semibold">Klien / Brand:</span>{" "}
                {delivery.project.client}
              </p>
              <p>
                <span className="font-semibold">Dibuat Oleh:</span>{" "}
                {delivery.createdBy.name}
              </p>
            </div>
            <div className="space-y-1">
              <p>
                <span className="font-semibold">Slot Loading Mall:</span>{" "}
                {delivery.loadingSlot ?? "-"}
              </p>
              <p>
                <span className="font-semibold">Gate Pass:</span>{" "}
                {GATE_PASS_STATUS_LABELS[delivery.gatePassStatus]}
              </p>
              <p>
                <span className="font-semibold">Driver / Plat:</span>{" "}
                {delivery.driverName ?? "________"} /{" "}
                {delivery.vehiclePlate ?? "________"}
              </p>
              <p>
                <span className="font-semibold">Catatan:</span>{" "}
                {delivery.notes ?? "-"}
              </p>
            </div>
          </section>

          <section className="mt-5">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-zinc-900 bg-zinc-100 text-left">
                  <th className="w-10 border border-zinc-400 px-2 py-2 text-center">
                    Muat
                  </th>
                  <th className="w-8 border border-zinc-400 px-2 py-2 text-center">
                    No
                  </th>
                  <th className="border border-zinc-400 px-2 py-2">
                    Kode & Nama Barang
                  </th>
                  <th className="border border-zinc-400 px-2 py-2">Sumber</th>
                  <th className="border border-zinc-400 px-2 py-2 text-right">
                    Qty Rencana
                  </th>
                  <th className="w-24 border border-zinc-400 px-2 py-2 text-right">
                    Qty Bawa
                  </th>
                  <th className="border border-zinc-400 px-2 py-2">
                    Catatan / Alasan Selisih
                  </th>
                </tr>
              </thead>
              <tbody>
                {delivery.items.map((item, idx) => {
                  const code = item.itemCode ?? item.material?.sku ?? "-";
                  const name = item.itemName || item.material?.name || "-";
                  const unit = item.itemUnit || item.material?.unit || "pcs";
                  const loadedDisplay =
                    item.dispatchStatus === "NOT_LOADED"
                      ? "0 (Tidak Dibawa)"
                      : item.loadedQty !== null
                        ? `${formatQty(Number(item.loadedQty))} ${unit}`
                        : "";

                  return (
                    <tr key={item.id}>
                      <td className="border border-zinc-400 px-2 py-2.5 text-center font-mono">
                        {item.dispatchStatus === "LOADED"
                          ? "[✓]"
                          : item.dispatchStatus === "NOT_LOADED"
                            ? "[✗]"
                            : "[ ]"}
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5 text-center">
                        {idx + 1}
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5">
                        <span className="font-mono text-[11px] text-zinc-600">
                          {code}
                        </span>{" "}
                        <span className="font-medium text-zinc-950">{name}</span>
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5">
                        {DELIVERY_ITEM_SOURCE_LABELS[item.sourceType]} (
                        {SUPPLY_BY_LABELS[item.supplyBy]})
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5 text-right font-medium">
                        {formatQty(Number(item.qty))} {unit}
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5 text-right">
                        {loadedDisplay}
                      </td>
                      <td className="border border-zinc-400 px-2 py-2.5 text-zinc-700">
                        {item.dispatchNote ?? item.note ?? ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <footer className="mt-10 grid grid-cols-3 gap-6 text-center text-xs">
            <div>
              <p className="font-semibold">Disiapkan Oleh (Gudang)</p>
              <div className="mt-14 border-b border-zinc-600" />
              <p className="mt-1 text-zinc-600">Nama & Tanda Tangan</p>
            </div>
            <div>
              <p className="font-semibold">Pengirim (Driver)</p>
              <div className="mt-14 border-b border-zinc-600" />
              <p className="mt-1 text-zinc-600">Nama & Tanda Tangan</p>
            </div>
            <div>
              <p className="font-semibold">Diterima Oleh (Lapangan)</p>
              <div className="mt-14 border-b border-zinc-600" />
              <p className="mt-1 text-zinc-600">Nama & Tanda Tangan</p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
