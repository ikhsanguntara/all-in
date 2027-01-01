export default function PreparingLoading() {
  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="h-7 w-64 animate-pulse rounded-lg bg-zinc-200" />
      <div className="flex gap-2">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200" />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="h-16 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-16 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-16 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-16 animate-pulse rounded-xl bg-zinc-200" />
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-zinc-200" />
    </div>
  );
}
