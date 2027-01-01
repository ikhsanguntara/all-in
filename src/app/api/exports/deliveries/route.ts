import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { AuthError, requireAuth, requireRole } from "@/lib/auth";
import { DELIVERY_STATUS_LABELS, WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDateId, sanitizeExcelCell } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const db = getDb();

    const deliveries = await db.delivery.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: { select: { name: true } },
        items: {
          include: {
            material: { select: { sku: true, name: true, unit: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Surat Jalan");
    sheet.addRow([
      "Kode SJ",
      "Proyek",
      "Status",
      "Tgl Jadwal",
      "SKU",
      "Material",
      "Qty Kirim",
      "Qty Diterima",
      "Satuan",
      "Kondisi",
      "Catatan",
    ]);

    for (const d of deliveries) {
      for (const item of d.items) {
        const code = item.itemCode ?? item.material?.sku ?? "-";
        const name = item.itemName || item.material?.name || "-";
        const unit = item.itemUnit || item.material?.unit || "-";
        sheet.addRow([
          sanitizeExcelCell(d.deliveryCode),
          sanitizeExcelCell(d.project.name),
          DELIVERY_STATUS_LABELS[d.status],
          formatDateId(d.scheduledDate),
          sanitizeExcelCell(code),
          sanitizeExcelCell(name),
          Number(item.qty),
          item.receivedQty !== null ? Number(item.receivedQty) : "",
          sanitizeExcelCell(unit),
          item.condition ?? "",
          sanitizeExcelCell(item.note ?? d.notes ?? ""),
        ]);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="rekap-surat-jalan.xlsx"',
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[exports/deliveries] Gagal export surat jalan:", error);
    return NextResponse.json(
      { error: "Gagal membuat file export surat jalan." },
      { status: 500 }
    );
  }
}
