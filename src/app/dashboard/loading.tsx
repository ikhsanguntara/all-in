export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-6xl space-y-4 animate-pulse">
        <div className="h-7 w-48 rounded bg-zinc-800" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-28 rounded-xl border border-zinc-800 bg-zinc-900/50" />
          <div className="h-28 rounded-xl border border-zinc-800 bg-zinc-900/50" />
          <div className="h-28 rounded-xl border border-zinc-800 bg-zinc-900/50" />
        </div>
      </div>
    </div>
  );
}
