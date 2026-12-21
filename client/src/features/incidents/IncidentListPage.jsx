import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { getApiError } from '../../api/http'
import { listIncidents } from './incidentApi'
import { SeverityBadge, StatusBadge } from './IncidentBadges'
import { referenceName } from './referenceName'

export default function IncidentListPage() {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState(null)
  const [error, setError] = useState('')
  const canCreate = user.role === 'Admin' || user.role === 'Engineer'

  useEffect(() => {
    let active = true
    listIncidents()
      .then((items) => { if (active) setIncidents(items) })
      .catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load incidents.')) })
    return () => { active = false }
  }, [])

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 sm:px-10 lg:py-16">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Response workspace</p><h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">Incidents</h1><p className="mt-3 text-sm text-slate-600">A shared view of active response and recently resolved work.</p></div>
        {canCreate && <Link to="/incidents/new" className="w-fit rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">Create incident</Link>}
      </div>
      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white">
        {incidents === null && !error ? <p className="p-6 text-sm text-slate-600">Loading incidents…</p> : incidents?.length === 0 ? <p className="p-6 text-sm text-slate-600">No incidents have been created yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-6 py-4 font-semibold">Incident</th><th className="px-6 py-4 font-semibold">Severity</th><th className="px-6 py-4 font-semibold">Status</th><th className="px-6 py-4 font-semibold">Assigned to</th><th className="px-6 py-4 font-semibold">Updated</th></tr></thead><tbody className="divide-y divide-slate-100">{incidents?.map((incident) => <tr key={incident.id} className="hover:bg-slate-50/70"><td className="px-6 py-4"><Link to={`/incidents/${incident.id}`} className="font-semibold text-slate-900 hover:text-emerald-800">{incident.title}</Link><span className="mt-1 block max-w-md truncate text-xs text-slate-500">{incident.description}</span></td><td className="px-6 py-4"><SeverityBadge severity={incident.severity} /></td><td className="px-6 py-4"><StatusBadge status={incident.status} /></td><td className="px-6 py-4 text-slate-600">{referenceName(incident.assignedTo)}</td><td className="px-6 py-4 text-slate-600">{new Date(incident.updatedAt).toLocaleString()}</td></tr>)}</tbody></table></div>
        )}
      </div>
    </section>
  )
}
