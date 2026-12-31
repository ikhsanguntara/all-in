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

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "text" in val) return String(val.text ?? "");
  if (typeof val === "object" && "result" in val)
    return String(val.result ?? "");
  return String(val).trim();
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const formData = await request.formData();
    const projectId = String(formData.get("projectId") ?? "");
    const file = formData.get("file");

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId wajib diisi." },
        { status: 400 }
      );
    }
    await requireProjectAccess(session, projectId);

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File Excel (.xlsx) wajib diunggah." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return NextResponse.json(
        { error: "Worksheet Excel kosong." },
        { status: 400 }
      );
    }

    const rows: Array<{
      orderNo: number;
      categoryCode: string | null;
      categoryName: string;
      categorySortIndex: number;
      subCategoryName: string | null;
      title: string;
      weight: number | null;
      startDate: string;
      endDate: string;
    }> = [];

    const todayStr = new Date().toISOString().slice(0, 10);

    sheet.eachRow((row, rowIndex) => {
      if (rowIndex === 1) return; // Header
      const categoryCode = cellToString(row.getCell(1).value) || null;
      const categoryName = cellToString(row.getCell(2).value);
      const subCategoryName = cellToString(row.getCell(3).value) || null;
      const title = cellToString(row.getCell(4).value);
      const weightRaw = cellToString(row.getCell(5).value);
      const startRaw = cellToString(row.getCell(6).value);
      const endRaw = cellToString(row.getCell(7).value);

      if (!title || !categoryName) return;

      const weight = weightRaw !== "" && !Number.isNaN(Number(weightRaw))
        ? Number(weightRaw)
        : null;

      const parsedStart = startRaw ? new Date(startRaw) : new Date(todayStr);
      const parsedEnd = endRaw ? new Date(endRaw) : parsedStart;

      rows.push({
        orderNo: rows.length + 1,
        categoryCode,
        categoryName,
        categorySortIndex: rows.length + 1,
        subCategoryName,
        title,
        weight,
        startDate: Number.isNaN(parsedStart.getTime())
          ? todayStr
          : parsedStart.toISOString().slice(0, 10),
        endDate: Number.isNaN(parsedEnd.getTime())
          ? todayStr
          : parsedEnd.toISOString().slice(0, 10),
      });
    });

    return NextResponse.json({ rows }, { status: 200 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[imports/boq] Gagal membaca file Excel:", error);
    return NextResponse.json(
      { error: "Gagal memproses file Excel BOQ." },
      { status: 500 }
    );
  }
}
