export default function UsersLoading() {
  return (
    <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <div className="w-full space-y-4 animate-pulse">
        <div className="h-7 w-64 rounded bg-zinc-800" />
        <div className="h-4 w-96 rounded bg-zinc-900" />
        <div className="h-64 rounded-xl border border-zinc-800 bg-zinc-900/50" />
      </div>
    </div>
  );
}
