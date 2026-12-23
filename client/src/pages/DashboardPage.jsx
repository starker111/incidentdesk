import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getApiError } from '../api/http'
import { listIncidents } from '../features/incidents/incidentApi'
import { SeverityBadge, StatusBadge } from '../features/incidents/IncidentBadges'
import { referenceName } from '../features/incidents/referenceName'
import { useAuth } from '../auth/useAuth'

const statuses = ['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']

function Metric({ label, value, note, tone = '' }) {
  return <article className="surface metric-card"><p className="metric-label">{label}</p><p className={`metric-value ${tone}`}>{value}</p><p className="mt-1 text-[11px] text-slate-500">{note}</p></article>
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [incidents, setIncidents] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([api.get('/incidents/summary'), listIncidents()])
      .then(([{ data }, items]) => { if (active) { setSummary(data.summary); setIncidents(items) } })
      .catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load the operations overview.')) })
    return () => { active = false }
  }, [])

  return <section className="page-wrap">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="page-eyebrow">Operations</p><h1 className="page-title">Overview</h1><p className="page-description">Incident activity and response status across your workspace.</p></div><div className="flex gap-2"><Link to="/incidents" className="button button-quiet">All incidents</Link>{user.role !== 'Viewer' && <Link to="/incidents/new" className="button button-primary">＋ Create incident</Link>}</div></div>
    {error && <p role="alert" className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    {!summary && !error && <div role="status" className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="surface h-28 animate-pulse bg-slate-50"/><div className="surface h-28 animate-pulse bg-slate-50"/><div className="surface h-28 animate-pulse bg-slate-50"/><div className="surface h-28 animate-pulse bg-slate-50"/></div>}
    {summary && <>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Active incidents" value={summary.active} note="Open, acknowledged, or in progress" />
        <Metric label="Critical · P1" value={summary.openBySeverity.P1} note="Active incidents requiring attention" tone="text-rose-700" />
        <Metric label="In progress" value={summary.statusCounts['In Progress']} note="Currently being investigated" />
        <Metric label="Resolved" value={summary.resolved} note={`${summary.closed} closed`} tone="text-emerald-700" />
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(250px,.75fr)]">
        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Recent incidents</h2><p className="mt-1 text-xs text-slate-500">Latest updated records</p></div><Link className="text-xs font-semibold text-indigo-700 hover:text-indigo-900" to="/incidents">View all →</Link></div>
          {!incidents?.length ? <div className="empty-state"><h3>No incidents yet</h3><p>When your team records an incident, it will appear here.</p>{user.role !== 'Viewer' && <Link to="/incidents/new" className="button button-primary mt-4">Create incident</Link>}</div> : <div className="divide-y divide-slate-100">{incidents.slice(0, 6).map((incident) => <Link key={incident.id} to={`/incidents/${incident.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition hover:bg-slate-50 focus:bg-slate-50"><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-slate-900">{incident.title}</span><span className="mt-1 block truncate text-[11px] text-slate-500">{referenceName(incident.assignedTo)} · updated {new Date(incident.updatedAt).toLocaleDateString()}</span></span><SeverityBadge severity={incident.severity}/><StatusBadge status={incident.status}/></Link>)}</div>}
        </section>
        <section className="surface p-5"><div className="flex items-start justify-between"><div><h2 className="text-sm font-semibold text-slate-900">Lifecycle</h2><p className="mt-1 text-xs text-slate-500">Incident count by current status</p></div><span className="text-xs text-slate-400">{summary.total} total</span></div><ul className="mt-5 space-y-4">{statuses.map((status) => { const count = summary.statusCounts[status] || 0; const width = summary.total ? `${Math.max(count ? 3 : 0, count / summary.total * 100)}%` : '0%'; return <li key={status}><div className="mb-1.5 flex justify-between text-xs"><span className="text-slate-600">{status}</span><span className="font-semibold tabular-nums text-slate-800">{count}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width }}/></div></li> })}</ul></section>
      </div>
    </>}
  </section>
}
