export default function MemberPortalLoading() {
  return (
    <div className="min-h-screen bg-ivory-soft p-6">
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-navy/15" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 rounded-2xl bg-navy/10" />
          <div className="h-64 rounded-2xl bg-navy/10" />
        </div>
      </div>
    </div>
  );
}
