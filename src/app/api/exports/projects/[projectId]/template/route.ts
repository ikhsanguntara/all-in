import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import {
  AuthError,
  requireAuth,
  requireProjectAccess,
  requireRole,
} from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";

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

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Template BOQ");
    sheet.addRow([
      "Kode Kategori",
      "Nama Kategori",
      "Subkategori / Zona",
      "Judul Pekerjaan",
      "Bobot %",
      "Tgl Mulai (YYYY-MM-DD)",
      "Tgl Selesai (YYYY-MM-DD)",
    ]);
    sheet.addRow([
      "A",
      "Pekerjaan Persiapan",
      "Area Depan",
      "Pemasangan Hoarding & Proteksi Lantai",
      15,
      "2026-01-01",
      "2026-01-05",
    ]);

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
