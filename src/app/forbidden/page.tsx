import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-zinc-950 px-4 text-zinc-100">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold">Akses Ditolak (403)</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Anda tidak memiliki izin untuk membuka halaman atau proyek ini.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200"
          >
            Kembali ke Beranda
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 sm:w-auto"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
