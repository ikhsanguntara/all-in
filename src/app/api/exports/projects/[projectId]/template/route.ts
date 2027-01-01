import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import {
  AuthError,
  requireAuth,
  requireProjectAccess,
  requireRole,
} from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { sanitizeExcelCell } from "@/lib/formatters";
import { buildStandardScheduleForProject } from "@/lib/standard-schedule";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);
    const { projectId } = await params;
    await requireProjectAccess(session, projectId);
    const db = getDb();
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { startDate: true },
    });

    const standardRows = buildStandardScheduleForProject(
      project?.startDate ?? new Date()
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Time Schedule Standar");
    sheet.addRow([
      "Kode Kategori",
      "Nama Kategori",
      "Subkategori / Predecessor",
      "Judul Pekerjaan",
      "Bobot %",
      "Tgl Mulai (YYYY-MM-DD)",
      "Tgl Selesai (YYYY-MM-DD)",
    ]);
    for (const row of standardRows) {
      sheet.addRow([
        sanitizeExcelCell(row.categoryCode),
        sanitizeExcelCell(row.categoryName),
        sanitizeExcelCell(row.subCategoryName ?? ""),
        sanitizeExcelCell(row.title),
        row.weight ?? 0,
        row.startDate,
        row.endDate,
      ]);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="template-boq.xlsx"',
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[exports/template] Gagal membuat template BOQ:", error);
    return NextResponse.json(
      { error: "Gagal membuat template BOQ." },
      { status: 500 }
    );
  }
}
