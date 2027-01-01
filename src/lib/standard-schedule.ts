export interface StandardScheduleItem {
  categoryCode: string;
  categoryName: string;
  categorySortIndex: number;
  title: string;
  startOffsetDays: number;
  durationDays: number;
  predecessor: string | null;
}

// Master Time Schedule Standar (PT. ALL INTERIOR — Retail Mall Fit-Out 55 hari)
export const STANDARD_SCHEDULE_ITEMS: readonly StandardScheduleItem[] = [
  // A. PREPARATION WORKS
  {
    categoryCode: "A",
    categoryName: "PREPARATION WORKS",
    categorySortIndex: 1,
    title: "Pekerjaan Persiapan",
    startOffsetDays: 0,
    durationDays: 1,
    predecessor: null,
  },
  {
    categoryCode: "A",
    categoryName: "PREPARATION WORKS",
    categorySortIndex: 1,
    title: "Site Marking",
    startOffsetDays: 1,
    durationDays: 1,
    predecessor: "4",
  },

  // B. INTERIOR & SHOPFRONT WORKS
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Screeding Lantai",
    startOffsetDays: 2,
    durationDays: 4,
    predecessor: "5",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pemasangan Keramik Lantai",
    startOffsetDays: 2,
    durationDays: 8,
    predecessor: "9SS",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pekerjaan Plafond Datar + Drop",
    startOffsetDays: 9,
    durationDays: 20,
    predecessor: "10",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pengecatan Plafon",
    startOffsetDays: 29,
    durationDays: 7,
    predecessor: "7",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pekerjaan Partisi",
    startOffsetDays: 23,
    durationDays: 7,
    predecessor: "21SS+7 days",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pengecatan Dinding + Partisi",
    startOffsetDays: 30,
    durationDays: 3,
    predecessor: "11",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Panel Dinding Kasir + Pintu",
    startOffsetDays: 26,
    durationDays: 7,
    predecessor: "21SS+10 days",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pekerjaan Rangka Shopfront",
    startOffsetDays: 9,
    durationDays: 14,
    predecessor: "10",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pemasangan Frame Stainless Shopfront + Lightbox",
    startOffsetDays: 23,
    durationDays: 18,
    predecessor: "14",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pemasangan Finishing Shopfront",
    startOffsetDays: 23,
    durationDays: 20,
    predecessor: "16SS",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Pemasangan Bifold Polycarbonate",
    startOffsetDays: 40,
    durationDays: 5,
    predecessor: "16",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Signage Shopfront",
    startOffsetDays: 42,
    durationDays: 5,
    predecessor: "17",
  },
  {
    categoryCode: "B",
    categoryName: "INTERIOR & SHOPFRONT WORKS",
    categorySortIndex: 2,
    title: "Install Rak Gudang",
    startOffsetDays: 9,
    durationDays: 20,
    predecessor: "10",
  },

  // C. BUILT-IN FURNITURE
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Shoes Display + Shelves",
    startOffsetDays: 16,
    durationDays: 20,
    predecessor: "10FS+7 days",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Bags Display + Shelves",
    startOffsetDays: 16,
    durationDays: 20,
    predecessor: "21SS",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "C-Wall + Shelves",
    startOffsetDays: 16,
    durationDays: 28,
    predecessor: "21SS",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Credenza Backwall Cashier",
    startOffsetDays: 35,
    durationDays: 3,
    predecessor: "22",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Accessories Display",
    startOffsetDays: 16,
    durationDays: 20,
    predecessor: "21SS",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Shades + CJ Display",
    startOffsetDays: 16,
    durationDays: 20,
    predecessor: "21SS",
  },
  {
    categoryCode: "C",
    categoryName: "BUILT-IN FURNITURE",
    categorySortIndex: 3,
    title: "Panel Cermin",
    startOffsetDays: 35,
    durationDays: 8,
    predecessor: "26",
  },

  // D. LOOSE FURNITURE
  {
    categoryCode: "D",
    categoryName: "LOOSE FURNITURE",
    categorySortIndex: 4,
    title: "Fitting Sofa",
    startOffsetDays: 38,
    durationDays: 5,
    predecessor: "24",
  },
  {
    categoryCode: "D",
    categoryName: "LOOSE FURNITURE",
    categorySortIndex: 4,
    title: "Fantasy Island + Overlapping Counter",
    startOffsetDays: 38,
    durationDays: 5,
    predecessor: "29SS",
  },
  {
    categoryCode: "D",
    categoryName: "LOOSE FURNITURE",
    categorySortIndex: 4,
    title: "Counter Kasir",
    startOffsetDays: 38,
    durationDays: 5,
    predecessor: "29SS",
  },

  // E. MEP WORKS
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pekerjaan Instalasi Listrik, Speaker, Telephone dan Kabel Data",
    startOffsetDays: 2,
    durationDays: 18,
    predecessor: "5",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title:
      "Pemasangan Lampu (downlight, cove light, emergency, 24 hour, TL, exit, shopfront)",
    startOffsetDays: 19,
    durationDays: 22,
    predecessor: "33",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pemasangan Lampu Furniture",
    startOffsetDays: 24,
    durationDays: 22,
    predecessor: "34SS+5 days",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pemasangan Power Outlet",
    startOffsetDays: 24,
    durationDays: 20,
    predecessor: "34SS+5 days",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pekerjaan Panel Listrik + Kabel Tufur",
    startOffsetDays: 19,
    durationDays: 7,
    predecessor: "33",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Test & Meger",
    startOffsetDays: 26,
    durationDays: 2,
    predecessor: "37",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pekerjaan AC (Ducting, Flexible, Box Diffuser)",
    startOffsetDays: 8,
    durationDays: 20,
    predecessor: "33SS+7 days",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pemasangan Supply dan Return Diffuser",
    startOffsetDays: 28,
    durationDays: 10,
    predecessor: "39",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Test & Commisioning AC",
    startOffsetDays: 37,
    durationDays: 2,
    predecessor: "40",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pekerjaan Instalasi Sprinkler",
    startOffsetDays: 8,
    durationDays: 15,
    predecessor: "33SS+7 days",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Pemasangan Head Sprinkler",
    startOffsetDays: 23,
    durationDays: 3,
    predecessor: "42",
  },
  {
    categoryCode: "E",
    categoryName: "MEP WORKS",
    categorySortIndex: 5,
    title: "Test Commisioning (Kuras & Isi Ulang Air)",
    startOffsetDays: 26,
    durationDays: 2,
    predecessor: "43",
  },

  // F. CLOSING & OPENING
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "GENERAL CLEANING",
    startOffsetDays: 47,
    durationDays: 0,
    predecessor: "18",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "CHECKLIST",
    startOffsetDays: 47,
    durationDays: 0,
    predecessor: "46",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "DEFECT WORKS",
    startOffsetDays: 47,
    durationDays: 2,
    predecessor: "47SS",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "HANDOVER",
    startOffsetDays: 49,
    durationDays: 0,
    predecessor: "48",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "VM DISPLAY",
    startOffsetDays: 49,
    durationDays: 3,
    predecessor: "49SS",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "DISMANTLE HOARDING",
    startOffsetDays: 52,
    durationDays: 0,
    predecessor: "50",
  },
  {
    categoryCode: "F",
    categoryName: "CLOSING & OPENING",
    categorySortIndex: 6,
    title: "OPENING",
    startOffsetDays: 53,
    durationDays: 0,
    predecessor: "51FS+1 day",
  },
];

export interface GeneratedScheduleRow {
  orderNo: number;
  categoryCode: string;
  categoryName: string;
  categorySortIndex: number;
  subCategoryName: string | null;
  title: string;
  weight: number | null;
  startDate: string;
  endDate: string;
}

export function buildStandardScheduleForProject(
  projectStartDate: Date
): GeneratedScheduleRow[] {
  const baseMs = projectStartDate.getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  const activeCount = STANDARD_SCHEDULE_ITEMS.filter(
    (item) => item.durationDays > 0
  ).length;
  const equalWeight =
    activeCount > 0 ? Number((100 / activeCount).toFixed(2)) : 0;

  return STANDARD_SCHEDULE_ITEMS.map((item, idx) => {
    const start = new Date(baseMs + item.startOffsetDays * dayMs);
    const endOffset =
      item.durationDays > 0
        ? item.startOffsetDays + item.durationDays - 1
        : item.startOffsetDays;
    const end = new Date(baseMs + endOffset * dayMs);

    return {
      orderNo: idx + 1,
      categoryCode: item.categoryCode,
      categoryName: item.categoryName,
      categorySortIndex: item.categorySortIndex,
      subCategoryName: item.predecessor
        ? `Pred: ${item.predecessor}`
        : null,
      title: item.title,
      weight: item.durationDays > 0 ? equalWeight : 0,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    };
  });
}
