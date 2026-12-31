import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { AuthError, requireAuth, requireProjectAccess } from "@/lib/auth";
import { TASK_STATUS_LABELS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDateId, sanitizeExcelCell } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(session, projectId);

    const db = getDb();
    const tasks = await db.projectTask.findMany({
      where: { projectId },
      orderBy: [{ categorySortIndex: "asc" }, { orderNo: "asc" }],
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Jadwal & Progres");
    sheet.addRow([
      "No",
      "Kode Kategori",
      "Kategori",
      "Subkategori / Zona",
      "Judul Pekerjaan",
      "Origin",
      "Supply By",
      "Bobot %",
      "Tgl Mulai",
      "Tgl Selesai",
      "Status",
      "Progres %",
    ]);

    for (const t of tasks) {
      sheet.addRow([
        t.orderNo,
        sanitizeExcelCell(t.categoryCode ?? ""),
        sanitizeExcelCell(t.categoryName),
        sanitizeExcelCell(t.subCategoryName ?? ""),
        sanitizeExcelCell(t.title),
        t.origin,
        t.supplyBy,
        t.weight !== null ? Number(t.weight) : "",
        formatDateId(t.startDate),
        formatDateId(t.endDate),
        TASK_STATUS_LABELS[t.status],
        t.progressPct,
      ]);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="jadwal-${projectId}.xlsx"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[exports/schedule] Gagal export jadwal:", error);
    return NextResponse.json(
      { error: "Gagal membuat file export jadwal." },
      { status: 500 }
    );
  }
}
