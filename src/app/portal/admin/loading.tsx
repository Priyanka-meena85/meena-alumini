export default function AdminPortalLoading() {
  return (
    <div className="min-h-screen bg-ivory-soft p-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-navy/15" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="h-24 rounded-xl bg-navy/10" />
          <div className="h-24 rounded-xl bg-navy/10" />
          <div className="h-24 rounded-xl bg-navy/10" />
          <div className="h-24 rounded-xl bg-navy/10" />
        </div>
        <div className="h-96 rounded-2xl bg-navy/10" />
      </div>
    </div>
  );
}
