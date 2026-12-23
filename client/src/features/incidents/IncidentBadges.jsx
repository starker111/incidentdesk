export function SeverityBadge({ severity }) {
  const priority = ['P1', 'P2', 'P3', 'P4'].includes(severity) ? severity : 'P4'
  return <span className={`badge badge-${priority.toLowerCase()}`}><span aria-hidden="true">{priority === 'P1' ? '▲' : '●'}</span>{priority}</span>
}

export function StatusBadge({ status }) {
  const resolved = status === 'Resolved' || status === 'Closed'
  return <span className={`badge ${resolved ? 'badge-resolved' : 'badge-status'}`}><span className="size-1.5 rounded-full bg-current" aria-hidden="true"/>{status}</span>
}
