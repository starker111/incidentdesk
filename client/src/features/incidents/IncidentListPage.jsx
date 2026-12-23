import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { getApiError } from '../../api/http'
import { listIncidents } from './incidentApi'
import { SeverityBadge, StatusBadge } from './IncidentBadges'
import { referenceName } from './referenceName'

const statuses = ['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']
const priorities = ['P1', 'P2', 'P3', 'P4']

function IncidentRow({ incident }) {
  const shortId = String(incident.id).slice(-6).toUpperCase()
  return <tr className="group transition hover:bg-slate-50/80"><td className="px-4 py-3.5"><Link to={`/incidents/${incident.id}`} className="block max-w-[460px] truncate text-[13px] font-semibold text-slate-900 group-hover:text-indigo-700">{incident.title}</Link><span className="mt-1 block text-[10px] text-slate-500">INC-{shortId}</span></td><td className="px-4 py-3"><SeverityBadge severity={incident.severity}/></td><td className="px-4 py-3"><StatusBadge status={incident.status}/></td><td className="px-4 py-3 text-xs text-slate-600">{referenceName(incident.assignedTo)}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{new Date(incident.updatedAt).toLocaleString()}</td></tr>
}

export default function IncidentListPage() {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [severity, setSeverity] = useState('')
  const [sort, setSort] = useState('updated')
  const canCreate = user.role === 'Admin' || user.role === 'Engineer'

  useEffect(() => {
    let active = true
    listIncidents().then((items) => { if (active) setIncidents(items) }).catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load incidents.')) })
    return () => { active = false }
  }, [])

  const visible = useMemo(() => {
    if (!incidents) return []
    const needle = query.trim().toLowerCase()
    return incidents.filter((item) => (!needle || `${item.title} ${item.description} ${item.id}`.toLowerCase().includes(needle)) && (!status || item.status === status) && (!severity || item.severity === severity)).slice().sort((a, b) => sort === 'priority' ? a.severity.localeCompare(b.severity) || new Date(b.updatedAt) - new Date(a.updatedAt) : new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [incidents, query, status, severity, sort])
  const filtered = Boolean(query || status || severity)
  function reset() { setQuery(''); setStatus(''); setSeverity(''); setSort('updated') }

  return <section className="page-wrap">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="page-eyebrow">Response workspace</p><h1 className="page-title">Incidents</h1><p className="page-description">Track severity, ownership, and lifecycle across your response queue.</p></div>{canCreate && <Link to="/incidents/new" className="button button-primary">＋ Create incident</Link>}</div>
    {error && <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button className="font-semibold underline" onClick={() => window.location.reload()}>Retry</button></div>}
    <section aria-label="Filter incidents" className="surface mt-6 grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[minmax(200px,1fr)_170px_140px_155px_auto]"><label className="sr-only" htmlFor="incident-search">Search incidents</label><input id="incident-search" className="field" type="search" placeholder="Search incidents…" value={query} onChange={(event) => setQuery(event.target.value)}/><label className="sr-only" htmlFor="status-filter">Filter by status</label><select id="status-filter" className="field" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select><label className="sr-only" htmlFor="severity-filter">Filter by priority</label><select id="severity-filter" className="field" value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All priorities</option>{priorities.map((value) => <option key={value}>{value}</option>)}</select><label className="sr-only" htmlFor="incident-sort">Sort incidents</label><select id="incident-sort" className="field" value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">Recently updated</option><option value="priority">Highest priority</option></select><button className="button button-quiet" onClick={reset} disabled={!filtered && sort === 'updated'}>Reset</button></section>
    {incidents === null && !error && <div role="status" className="surface mt-4 animate-pulse p-8 text-sm text-slate-500">Loading incidents…</div>}
    {incidents && <section className="surface mt-4 overflow-hidden" aria-label="Incident results"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><span className="text-xs font-semibold text-slate-700">{visible.length} {visible.length === 1 ? 'incident' : 'incidents'}</span><span className="text-[11px] text-slate-400">Showing loaded records</span></div>{visible.length === 0 ? <div className="empty-state"><h3>{filtered ? 'No matching incidents' : 'No incidents yet'}</h3><p>{filtered ? 'Try changing your search or filters.' : 'Incidents created by your team will appear here.'}</p>{filtered && <button className="button button-quiet mt-4" onClick={reset}>Clear filters</button>}{!filtered && canCreate && <Link className="button button-primary mt-4" to="/incidents/new">Create incident</Link>}</div> : <>
      <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[690px] text-left"><thead className="border-b border-slate-100 bg-slate-50/70"><tr><th className="table-heading px-4 py-3">Incident</th><th className="table-heading px-4 py-3">Priority</th><th className="table-heading px-4 py-3">Status</th><th className="table-heading px-4 py-3">Assignee</th><th className="table-heading px-4 py-3">Updated</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((incident) => <IncidentRow key={incident.id} incident={incident}/>)}</tbody></table></div>
      <div className="divide-y divide-slate-100 md:hidden">{visible.map((incident) => <Link key={incident.id} to={`/incidents/${incident.id}`} className="block px-4 py-4 hover:bg-slate-50 focus:bg-slate-50"><div className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block truncate text-[13px] font-semibold text-slate-900">{incident.title}</span><span className="mt-1 block text-[10px] text-slate-500">INC-{String(incident.id).slice(-6).toUpperCase()}</span></span><SeverityBadge severity={incident.severity}/></div><div className="mt-3 flex flex-wrap items-center gap-2"><StatusBadge status={incident.status}/><span className="text-[11px] text-slate-500">{referenceName(incident.assignedTo)}</span><time className="ml-auto text-[10px] text-slate-500">{new Date(incident.updatedAt).toLocaleDateString()}</time></div></Link>)}</div>
    </>}</section>}
  </section>
}
