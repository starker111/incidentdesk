export function SeverityBadge({ severity }) {
  const colors = {
    P1: 'bg-rose-100 text-rose-800',
    P2: 'bg-orange-100 text-orange-800',
    P3: 'bg-amber-100 text-amber-800',
    P4: 'bg-slate-100 text-slate-700',
  }
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${colors[severity] || colors.P4}`}>{severity}</span>
}

export function StatusBadge({ status }) {
  return <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">{status}</span>
}
