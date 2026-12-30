export default function Status({ error, reload }) {
  if (error) return <div role="alert" className="py-12 text-center">
    <p className="mb-4">{error}</p><button className="outline-btn" onClick={reload}>Try again</button>
  </div>;
  return <div className="stay-grid py-6" role="status" aria-label="Loading stays">
    {[1, 2, 3, 4].map(i => <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-100" />)}
  </div>;
}
