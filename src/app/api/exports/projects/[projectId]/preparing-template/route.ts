import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import {
  AuthError,
  requireAuth,
  requireProjectAccess,
  requireRole,
} from "@/lib/auth";
import { FIELD_ROLES } from "@/lib/constants";
import { sanitizeExcelCell } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);
    const { projectId } = await context.params;
    await requireProjectAccess(session, projectId);

    const url = new URL(request.url);
    const templateType = url.searchParams.get("type") === "spec" ? "spec" : "request";

    const workbook = new ExcelJS.Workbook();
    if (templateType === "spec") {
      const sheet = workbook.addWorksheet("Material Specification");
      sheet.addRow([
        "Description",
        "Brand",
        "Code",
        "Category",
        "Location / Area",
        "Supplier",
        "PIC",
        "QTY",
        "Unit",
        "Price",
        "Notes",
        "Sample Status",
      ]);
      sheet.addRow([
        sanitizeExcelCell("Floor Tile TL-01"),
        sanitizeExcelCell("Garuda"),
        sanitizeExcelCell("Cemento Milano 600 x 600 mm"),
        sanitizeExcelCell("Flooring"),
        sanitizeExcelCell("Area Sales"),
        sanitizeExcelCell("PT Gading Mas Multiprima"),
        sanitizeExcelCell("Charlie 081802345678"),
        10,
        sanitizeExcelCell("dus"),
        259200,
        sanitizeExcelCell("1 dus = 4 pcs (1,44 sqm)"),
        sanitizeExcelCell("Approved"),
      ]);
      sheet.addRow([
        sanitizeExcelCell("Laminate LM-01 White Laminate"),
        sanitizeExcelCell("AICA"),
        sanitizeExcelCell("Pure Cool White AKW-13002-KN74"),
        sanitizeExcelCell("Laminate"),
        sanitizeExcelCell("Storage door, Cashier counter"),
        sanitizeExcelCell("Abadi Klender"),
        sanitizeExcelCell("081286884784"),
        25,
        sanitizeExcelCell("lbr"),
        574000,
        sanitizeExcelCell("include PPN"),
        sanitizeExcelCell("Approved"),
      ]);
    } else {
      const sheet = workbook.addWorksheet("Propose Kebutuhan SPV");
      sheet.addRow([
        "Kategori",
        "Nama Bahan",
        "Qty",
        "Satuan",
        "Keterangan",
      ]);
      sheet.addRow([
        sanitizeExcelCell("Partisi"),
        sanitizeExcelCell("Hollow 4x4 Galvalum"),
        50,
        sanitizeExcelCell("pcs"),
        sanitizeExcelCell("Rangka partisi area depan"),
      ]);
      sheet.addRow([
        sanitizeExcelCell("Plafond"),
        sanitizeExcelCell("Hollow 2x4 Galvalum"),
        40,
        sanitizeExcelCell("pcs"),
        sanitizeExcelCell("Rangka plafond utama"),
      ]);
      sheet.addRow([
        sanitizeExcelCell("MEP / Kabel"),
        sanitizeExcelCell("Kabel NYM 3x2.5mm Eterna"),
        5,
        sanitizeExcelCell("roll"),
        sanitizeExcelCell("Jalur stopkontak"),
      ]);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const fileName =
      templateType === "spec"
        ? `template-material-list-${projectId}.xlsx`
        : `template-kebutuhan-spv-${projectId}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[preparing-template] Gagal membuat template:", error);
    return NextResponse.json(
      { error: "Gagal mengunduh template Excel." },
      { status: 500 }
    );
  }
}
