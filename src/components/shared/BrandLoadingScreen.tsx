/* eslint-disable @next/next/no-img-element */

interface BrandLoadingScreenProps {
  label?: string;
}

/**
 * Layar loading standar aplikasi dengan logo All Interior Ops (`/logo-ai.png`).
 */
export function BrandLoadingScreen({
  label = "Memuat halaman...",
}: BrandLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 px-4 py-12"
    >
      <div className="relative flex items-center justify-center">
        <span className="absolute h-20 w-20 animate-ping rounded-2xl bg-amber-400/20" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-950 p-2 shadow-sm">
          <img
            src="/logo-ai.png"
            alt="All Interior Ops"
            className="h-full w-full rounded-lg object-cover"
          />
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold tracking-tight text-zinc-900">
          All Interior Ops
        </p>
        <p className="mt-1 text-xs text-zinc-500">{label}</p>
      </div>
    </div>
  );
}
