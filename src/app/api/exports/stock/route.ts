import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { AuthError, requireAuth, requireRole } from "@/lib/auth";
import { WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDateTimeId, sanitizeExcelCell } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const db = getDb();

    const [materials, movements] = await Promise.all([
      db.material.findMany({ orderBy: { sku: "asc" } }),
      db.stockMovement.findMany({
        where: projectId ? { projectId } : undefined,
        include: {
          material: { select: { sku: true, name: true, unit: true } },
          project: { select: { name: true } },
          createdBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
    ]);

    const workbook = new ExcelJS.Workbook();
    const stockSheet = workbook.addWorksheet("Stok Pusat");
    stockSheet.addRow(["SKU", "Nama Material", "Satuan", "Stok Pusat", "Min. Stok", "Status"]);
    for (const m of materials) {
      stockSheet.addRow([
        sanitizeExcelCell(m.sku),
        sanitizeExcelCell(m.name),
        sanitizeExcelCell(m.unit),
        Number(m.centralStockQty),
        Number(m.minStock),
        m.isActive ? "Aktif" : "Nonaktif",
      ]);
    }

    const mvSheet = workbook.addWorksheet("Riwayat Mutasi");
    mvSheet.addRow([
      "Waktu",
      "Proyek",
      "SKU",
      "Material",
      "Scope",
      "Tipe",
      "Qty",
      "Saldo Setelah",
      "Catatan",
      "Oleh",
    ]);
    for (const mv of movements) {
      mvSheet.addRow([
        formatDateTimeId(mv.createdAt),
        sanitizeExcelCell(mv.project?.name ?? "Gudang Pusat"),
        sanitizeExcelCell(mv.material.sku),
        sanitizeExcelCell(mv.material.name),
        mv.scope,
        mv.type,
        Number(mv.qty),
        Number(mv.stockAfter),
        sanitizeExcelCell(mv.referenceNote ?? "-"),
        sanitizeExcelCell(mv.createdBy.name),
      ]);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="rekap-stok.xlsx"',
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[exports/stock] Gagal export stok:", error);
    return NextResponse.json(
      { error: "Gagal membuat file export stok." },
      { status: 500 }
    );
  }
}
