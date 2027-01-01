"use client";

import { Printer } from "lucide-react";

export function PrintDeliveryButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
    >
      <Printer className="h-4 w-4" />
      Cetak / Simpan PDF
    </button>
  );
}
