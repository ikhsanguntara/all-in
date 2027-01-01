export default function SettingsLoading() {
  return (
    <div className="min-h-screen bg-zinc-100 p-6 text-zinc-900">
      <div className="mx-auto max-w-6xl space-y-4 animate-pulse">
        <div className="h-7 w-64 rounded bg-zinc-100" />
        <div className="h-4 w-96 rounded bg-white" />
        <div className="h-64 rounded-xl border border-zinc-200 bg-white" />
      </div>
    </div>
  );
}
