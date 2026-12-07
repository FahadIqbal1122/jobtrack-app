export default function Spinner({ fullScreen = false }: { fullScreen?: boolean }) {
  const circle = (
    <div
      className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600"
      role="status"
      aria-label="Loading"
    />
  );
  if (!fullScreen) return <div className="flex justify-center py-12">{circle}</div>;
  return <div className="flex min-h-screen items-center justify-center">{circle}</div>;
}
