import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import {
  AuthError,
  requireAuth,
  requireProjectAccess,
  requireRole,
} from "@/lib/auth";
import { FIELD_ROLES, MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { processAndSaveWebpImage } from "@/lib/image-storage";

export const dynamic = "force-dynamic";

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if ("hyperlink" in val && typeof val.hyperlink === "string") {
      return val.text ? String(val.text).trim() : val.hyperlink.trim();
    }
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join("").trim();
    }
    if ("text" in val) return String(val.text ?? "").trim();
    if ("result" in val) return String(val.result ?? "").trim();
  }
  return String(val).trim();
}

function parseFlexNumber(raw: string): number | null {
  const cleaned = raw.replace(/\*/g, "").replace(/,/g, "").trim();
  if (!cleaned || cleaned === "-") return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

function cleanDash(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-") return null;
  return trimmed;
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const formData = await request.formData();
    const projectId = String(formData.get("projectId") ?? "");
    const importType = String(formData.get("importType") ?? "request");
    const file = formData.get("file");

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId wajib diisi." },
        { status: 400 }
      );
    }
    await requireProjectAccess(session, projectId);

    if (importType === "spec") {
      requireRole(session, MANAGER_ROLES);
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File Excel (.xlsx) wajib diunggah." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const sheet =
      workbook.getWorksheet("Material Specification") ?? workbook.worksheets[0];
    if (!sheet) {
      return NextResponse.json(
        { error: "Worksheet Excel kosong." },
        { status: 400 }
      );
    }

    const db = getDb();

    if (importType === "spec") {
      const specs: Array<{
        excelRow: number;
        category: string;
        itemName: string;
        brand: string | null;
        code: string | null;
        specification: string;
        locationArea: string | null;
        supplier: string | null;
        pic: string | null;
        qty: number | null;
        unit: string | null;
        price: number | null;
        sampleStatus: string | null;
        note: string | null;
      }> = [];

      // Detect PT. ALL INTERIOR Material Specification header row (e.g. Row 10)
      let specHeaderRowIdx: number | null = null;
      const colMap: Record<string, number> = {};

      for (let r = 1; r <= Math.min(25, sheet.rowCount); r++) {
        const row = sheet.getRow(r);
        const found: Record<string, number> = {};
        row.eachCell((cell, colNumber) => {
          const text = cellToString(cell.value).toLowerCase();
          if (text) found[text] = colNumber;
        });
        if (found["description"] && found["category"]) {
          specHeaderRowIdx = r;
          Object.assign(colMap, found);
          break;
        }
      }

      if (specHeaderRowIdx !== null) {
        const descCol = colMap["description"];
        const brandCol = colMap["brand"];
        const codeCol = colMap["code"];
        const catCol = colMap["category"];
        const locCol = colMap["location / area"] ?? colMap["location"];
        const supCol = colMap["supplier"];
        const picCol = colMap["pic"];
        const qtyCol = colMap["qty"];
        const unitCol = colMap["unit"];
        const priceCol = colMap["price"];
        const notesCol = colMap["notes"] ?? colMap["note"];
        const sampleCol = colMap["sample status"];

        sheet.eachRow((row, rowIndex) => {
          if (rowIndex <= specHeaderRowIdx!) return;
          const itemName = descCol ? cellToString(row.getCell(descCol).value) : "";
          if (!itemName) return;

          const brand = brandCol ? cleanDash(cellToString(row.getCell(brandCol).value)) : null;
          const code = codeCol ? cleanDash(cellToString(row.getCell(codeCol).value)) : null;
          const category =
            (catCol ? cleanDash(cellToString(row.getCell(catCol).value)) : null) ??
            "Umum";
          const locationArea = locCol
            ? cleanDash(cellToString(row.getCell(locCol).value))
            : null;
          const supplier = supCol
            ? cleanDash(cellToString(row.getCell(supCol).value))
            : null;
          const pic = picCol ? cleanDash(cellToString(row.getCell(picCol).value)) : null;
          const qty = qtyCol ? parseFlexNumber(cellToString(row.getCell(qtyCol).value)) : null;
          const unit = unitCol ? cleanDash(cellToString(row.getCell(unitCol).value)) : null;
          const price = priceCol
            ? parseFlexNumber(cellToString(row.getCell(priceCol).value))
            : null;
          const note = notesCol
            ? cleanDash(cellToString(row.getCell(notesCol).value))
            : null;
          const sampleStatus = sampleCol
            ? cleanDash(cellToString(row.getCell(sampleCol).value))
            : null;

          specs.push({
            excelRow: rowIndex,
            category,
            itemName,
            brand,
            code,
            specification: code ?? brand ?? itemName,
            locationArea,
            supplier,
            pic,
            qty,
            unit,
            price,
            sampleStatus,
            note,
          });
        });
      } else {
        // Fallback: simple 6-column template
        sheet.eachRow((row, rowIndex) => {
          if (rowIndex === 1) return;
          const category = cellToString(row.getCell(1).value) || "Umum";
          const itemName = cellToString(row.getCell(2).value);
          const specification = cellToString(row.getCell(3).value);
          const qty = parseFlexNumber(cellToString(row.getCell(4).value));
          const unit = cleanDash(cellToString(row.getCell(5).value));
          const note = cleanDash(cellToString(row.getCell(6).value));
          if (!itemName || !specification) return;
          specs.push({
            excelRow: rowIndex,
            category,
            itemName,
            brand: null,
            code: null,
            specification,
            locationArea: null,
            supplier: null,
            pic: null,
            qty,
            unit,
            price: null,
            sampleStatus: null,
            note,
          });
        });
      }

      if (specs.length === 0) {
        return NextResponse.json(
          { error: "Tidak ada baris Material List valid di file Excel." },
          { status: 400 }
        );
      }

      const maxSort = await db.projectMaterialSpec.aggregate({
        where: { projectId },
        _max: { sortOrder: true },
      });
      const baseOrder = maxSort._max.sortOrder ?? 0;

      // Map embedded Excel images by 1-based row number
      const imagesByRow = new Map<number, Buffer[]>();
      const minImageRow = specHeaderRowIdx !== null ? specHeaderRowIdx + 1 : 2;
      for (const img of sheet.getImages()) {
        const tlRow = Math.floor(img.range.tl.nativeRow) + 1;
        if (tlRow < minImageRow) continue;
        const imgData = workbook.getImage(Number(img.imageId));
        if (!imgData?.buffer) continue;
        const buf = Buffer.isBuffer(imgData.buffer)
          ? imgData.buffer
          : Buffer.from(imgData.buffer);
        const list = imagesByRow.get(tlRow) ?? [];
        list.push(buf);
        imagesByRow.set(tlRow, list);
      }

      let savedImageCount = 0;
      for (let idx = 0; idx < specs.length; idx++) {
        const s = specs[idx];
        const createdSpec = await db.projectMaterialSpec.create({
          data: {
            projectId,
            category: s.category,
            itemName: s.itemName,
            brand: s.brand,
            code: s.code,
            specification: s.specification,
            locationArea: s.locationArea,
            supplier: s.supplier,
            pic: s.pic,
            qty: s.qty,
            unit: s.unit,
            price: s.price,
            sampleStatus: s.sampleStatus,
            orderStatus: "NEED_ORDER",
            note: s.note,
            sortOrder: baseOrder + idx + 1,
          },
          select: { id: true, itemName: true },
        });

        const rowImages = imagesByRow.get(s.excelRow);
        if (rowImages && rowImages.length > 0) {
          for (let imgIdx = 0; imgIdx < rowImages.length; imgIdx++) {
            try {
              const saved = await processAndSaveWebpImage({
                inputBuffer: rowImages[imgIdx],
                projectId,
                folder: "material-specs",
                allowAnySharpFormat: true,
              });
              await db.attachment.create({
                data: {
                  projectId,
                  entityType: "MATERIAL_SPEC",
                  entityId: createdSpec.id,
                  stage: "SAMPLE",
                  isClientVisible: false,
                  storagePath: saved.storagePath,
                  originalName: `spec-${s.excelRow}-${imgIdx + 1}.webp`,
                  mimeType: saved.mimeType,
                  sizeBytes: saved.sizeBytes,
                  caption: createdSpec.itemName.split("\n")[0]?.slice(0, 120) ?? null,
                  uploadedById: session.user.id,
                },
              });
              savedImageCount++;
            } catch (imgErr) {
              console.warn(
                `[preparing-import] Gagal memproses gambar baris ${s.excelRow}:`,
                imgErr
              );
            }
          }
        }
      }

      await recordAuditLog(db, {
        projectId,
        entityType: "MATERIAL_SPEC",
        entityId: projectId,
        action: "IMPORT",
        newValue: { importedCount: specs.length, savedImageCount },
        userId: session.user.id,
      });

      return NextResponse.json({
        importedCount: specs.length,
        savedImageCount,
        message: `${specs.length} item Material List & ${savedImageCount} gambar berhasil diimport.`,
      });
    }

    const requests: Array<{
      category: string;
      itemName: string;
      qty: number;
      unit: string;
      note: string | null;
    }> = [];

    sheet.eachRow((row, rowIndex) => {
      if (rowIndex === 1) return;
      const category = cellToString(row.getCell(1).value) || "Umum";
      const itemName = cellToString(row.getCell(2).value);
      const qtyRaw = parseFlexNumber(cellToString(row.getCell(3).value));
      const unit = cellToString(row.getCell(4).value) || "pcs";
      const note = cleanDash(cellToString(row.getCell(5).value));
      if (!itemName || qtyRaw === null) return;
      requests.push({
        category,
        itemName,
        qty: qtyRaw,
        unit,
        note,
      });
    });

    if (requests.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada baris kebutuhan bahan valid di file Excel." },
        { status: 400 }
      );
    }

    await db.$transaction(async (tx) => {
      await tx.projectMaterialRequest.createMany({
        data: requests.map((r) => ({
          projectId,
          category: r.category,
          requestType: "MATERIAL",
          inventoryItemId: null,
          itemName: r.itemName,
          qty: r.qty,
          unit: r.unit,
          note: r.note,
          status: "PROPOSED",
          requestedById: session.user.id,
        })),
      });

      await recordAuditLog(tx, {
        projectId,
        entityType: "MATERIAL_REQUEST",
        entityId: projectId,
        action: "IMPORT",
        newValue: { importedCount: requests.length },
        userId: session.user.id,
      });
    });

    return NextResponse.json({
      importedCount: requests.length,
      message: `${requests.length} baris kebutuhan bahan berhasil diimport.`,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[preparing-import] Gagal import Excel:", error);
    return NextResponse.json(
      { error: "Gagal memproses file Excel." },
      { status: 500 }
    );
  }
}
