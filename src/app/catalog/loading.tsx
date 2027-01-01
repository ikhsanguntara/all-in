export default function CatalogLoading() {
  return (
    <div className="min-h-screen bg-zinc-100 p-6 text-zinc-900">
      <div className="mx-auto max-w-6xl space-y-4 animate-pulse">
        <div className="h-7 w-56 rounded bg-zinc-100" />
        <div className="h-10 w-full rounded-lg bg-white" />
        <div className="h-64 rounded-xl border border-zinc-200 bg-white" />
      </div>
    </div>
  );
}
