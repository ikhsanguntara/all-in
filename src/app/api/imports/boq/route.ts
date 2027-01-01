import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import pdfParse, { type PdfPageData } from "pdf-parse/lib/pdf-parse.js";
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
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === "object" && "text" in val) return String(val.text ?? "");
  if (typeof val === "object" && "result" in val)
    return String(val.result ?? "");
  return String(val).trim();
}

function parseScheduleDate(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  // Handle MS Project format like "Mon 16/11/26" or "16/11/2026"
  const dmy = trimmed.match(/(?:[A-Za-z]{3}\s+)?(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    const d = new Date(Date.UTC(year, month - 1, day));
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const iso = new Date(trimmed);
  return Number.isNaN(iso.getTime()) ? fallback : iso.toISOString().slice(0, 10);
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
        { error: "File Excel (.xlsx) atau PDF (.pdf) wajib diunggah." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    const isPdf =
      fileName.endsWith(".pdf") || file.type === "application/pdf";
    const arrayBuffer = await file.arrayBuffer();
    const todayStr = new Date().toISOString().slice(0, 10);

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

    if (isPdf) {
      const pdfData = await pdfParse(Buffer.from(arrayBuffer), {
        pagerender: async (pageData: PdfPageData) => {
          const textContent = await pageData.getTextContent({
            normalizeWhitespace: true,
            disableCombineTextItems: false,
          });
          const rowsByY: Array<{ y: number; items: Array<{ x: number; str: string }> }> = [];
          for (const item of textContent.items) {
            const str = item.str.trim();
            if (!str) continue;
            const x = item.transform[4] ?? 0;
            const y = item.transform[5] ?? 0;
            const existingRow = rowsByY.find((r) => Math.abs(r.y - y) <= 3);
            if (existingRow) {
              existingRow.items.push({ x, str });
            } else {
              rowsByY.push({ y, items: [{ x, str }] });
            }
          }
          rowsByY.sort((a, b) => b.y - a.y);
          return rowsByY
            .map((r) =>
              r.items
                .sort((a, b) => a.x - b.x)
                .map((i) => i.str)
                .join(" ")
            )
            .join("\n");
        },
      });
      const rawLines = pdfData.text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const scheduleRegex =
        /^(?:(\d+)\s+)?(.+?)\s+(\d+)\s*days?\s+((?:[A-Za-z]{3}\s+)?\d{1,2}\/\d{1,2}\/\d{2,4})\s+((?:[A-Za-z]{3}\s+)?\d{1,2}\/\d{1,2}\/\d{2,4})(?:\s+(.+))?$/i;

      let currentCat = "UMUM";
      let catIdx = 0;
      const catCodes = ["A", "B", "C", "D", "E", "F", "G", "H"];
      let pendingPrefix = "";

      for (const line of rawLines) {
        // Ignore header/footer noise
        if (
          /^(ID\s+Task Name|PT\.\s+ALL INTERIOR|Page\s+\d+|Project:|Date:|Qtr\s+\d|November\s+\d|December\s+\d|Task$|Split$|Milestone$|Summary$)/i.test(
            line
          )
        ) {
          pendingPrefix = "";
          continue;
        }

        const combined = pendingPrefix ? `${pendingPrefix} ${line}` : line;
        const match = combined.match(scheduleRegex);
        if (!match) {
          // Buffer wrapped task title lines (e.g. "34 Pemasangan Lampu (...)")
          if (
            !line.match(/^\d{2}\/\d{2}$/) &&
            !line.match(/^(\d{2}\s+){3,}/) &&
            line.length < 140
          ) {
            pendingPrefix = combined;
          } else {
            pendingPrefix = "";
          }
          continue;
        }

        pendingPrefix = "";
        const taskName = match[2].trim();
        const durationDays = Number(match[3]);
        const startDate = parseScheduleDate(match[4], todayStr);
        const endDate = parseScheduleDate(match[5], startDate);
        const predRaw = match[6]?.trim() ?? "";

        // Skip top-level project summary row
        if (taskName.includes("@") || taskName.includes("CHARLES & KEITH")) {
          continue;
        }

        const isSummaryCategory =
          taskName === taskName.toUpperCase() &&
          (taskName.includes("WORKS") || taskName.includes("FURNITURE"));
        if (isSummaryCategory) {
          currentCat = taskName;
          catIdx++;
          continue;
        }

        if (
          /^(GENERAL CLEANING|CHECKLIST|DEFECT WORKS|HANDOVER|VM DISPLAY|DISMANTLE HOARDING|OPENING)/i.test(
            taskName
          ) &&
          currentCat !== "CLOSING & OPENING"
        ) {
          currentCat = "CLOSING & OPENING";
          catIdx++;
        }

        rows.push({
          orderNo: rows.length + 1,
          categoryCode: catCodes[Math.max(0, catIdx - 1)] ?? String(catIdx),
          categoryName: currentCat,
          categorySortIndex: Math.max(1, catIdx),
          subCategoryName: predRaw ? `Pred: ${predRaw}` : null,
          title: taskName,
          weight: durationDays > 0 ? durationDays : 0,
          startDate,
          endDate,
        });
      }

      if (rows.length === 0) {
        return NextResponse.json(
          {
            error:
              "Tidak ada baris jadwal MS Project yang terbaca dari file PDF.",
          },
          { status: 400 }
        );
      }

      // Auto-normalize duration-based weights to 100%
      const totalDur = rows.reduce((sum, r) => sum + (r.weight ?? 0), 0);
      if (totalDur > 0) {
        for (const r of rows) {
          r.weight =
            r.weight && r.weight > 0
              ? Number(((r.weight / totalDur) * 100).toFixed(2))
              : 0;
        }
      }

      return NextResponse.json({ rows }, { status: 200 });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return NextResponse.json(
        { error: "Worksheet Excel kosong." },
        { status: 400 }
      );
    }

    // Check if MS Project export format (header contains "Task Name" & "Start" & "Finish")
    let msHeaderRow: number | null = null;
    const msCols: Record<string, number> = {};
    for (let r = 1; r <= Math.min(10, sheet.rowCount); r++) {
      const found: Record<string, number> = {};
      sheet.getRow(r).eachCell((cell, colNumber) => {
        const text = cellToString(cell.value).toLowerCase();
        if (text) found[text] = colNumber;
      });
      if (found["task name"] && found["start"] && found["finish"]) {
        msHeaderRow = r;
        Object.assign(msCols, found);
        break;
      }
    }

    if (msHeaderRow !== null) {
      let currentCat = "UMUM";
      let catIdx = 0;
      const catCodes = ["A", "B", "C", "D", "E", "F", "G", "H"];

      sheet.eachRow((row, rowIndex) => {
        if (rowIndex <= msHeaderRow!) return;
        const taskName = cellToString(row.getCell(msCols["task name"]).value);
        if (!taskName) return;

        const startRaw = cellToString(row.getCell(msCols["start"]).value);
        const finishRaw = cellToString(row.getCell(msCols["finish"]).value);
        const predRaw = msCols["predecessors"]
          ? cellToString(row.getCell(msCols["predecessors"]).value)
          : "";

        // Detect summary category rows (ALL CAPS with "WORKS" or "FURNITURE")
        const isSummaryCategory =
          taskName === taskName.toUpperCase() &&
          (taskName.includes("WORKS") || taskName.includes("FURNITURE"));
        if (isSummaryCategory) {
          currentCat = taskName;
          catIdx++;
          return;
        }

        // Skip top-level project summary row if it has "@"
        if (taskName.includes("@") && rowIndex <= msHeaderRow! + 2) {
          return;
        }

        const startDate = parseScheduleDate(startRaw, todayStr);
        const endDate = parseScheduleDate(finishRaw, startDate);

        rows.push({
          orderNo: rows.length + 1,
          categoryCode: catCodes[catIdx] ?? String(catIdx + 1),
          categoryName: currentCat,
          categorySortIndex: Math.max(1, catIdx),
          subCategoryName: predRaw ? `Pred: ${predRaw}` : null,
          title: taskName,
          weight: null,
          startDate,
          endDate,
        });
      });

      // Auto-normalize duration-based weights to 100%
      const totalDur = rows.reduce((sum, r) => sum + (r.weight ?? 0), 0);
      if (totalDur > 0) {
        for (const r of rows) {
          r.weight =
            r.weight && r.weight > 0
              ? Number(((r.weight / totalDur) * 100).toFixed(2))
              : 0;
        }
      }

      return NextResponse.json({ rows }, { status: 200 });
    }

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

      const startDate = parseScheduleDate(startRaw, todayStr);
      const endDate = parseScheduleDate(endRaw, startDate);

      rows.push({
        orderNo: rows.length + 1,
        categoryCode,
        categoryName,
        categorySortIndex: rows.length + 1,
        subCategoryName,
        title,
        weight,
        startDate,
        endDate,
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
