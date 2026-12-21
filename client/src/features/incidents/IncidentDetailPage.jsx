import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { getApiError } from '../../api/http'
import { assignIncident, getIncident, listUsers, updateIncident } from './incidentApi'
import { SeverityBadge, StatusBadge } from './IncidentBadges'
import { referenceName } from './referenceName'
import CommentComposer from '../comments/CommentComposer'
import CommentList from '../comments/CommentList'

const nextStatus = {
  Open: 'Acknowledged',
  Acknowledged: 'In Progress',
  'In Progress': 'Resolved',
  Resolved: 'Closed',
  Closed: null,
}
const fieldClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100'

function referenceId(reference) {
  if (typeof reference === 'string' || typeof reference === 'number') return String(reference)
  if (!reference || typeof reference !== 'object') return null
  const id = reference.id ?? reference._id
  return id == null ? null : String(id)
}

export default function IncidentDetailPage() {
  const { incidentId } = useParams()
  const { user } = useAuth()
  const [incident, setIncident] = useState(null)
  const [auditLog, setAuditLog] = useState([])
  const [engineers, setEngineers] = useState([])
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [commentRefreshKey, setCommentRefreshKey] = useState(0)

  const reload = useCallback(async () => {
    const result = await getIncident(incidentId)
    setIncident(result.incident)
    setAuditLog(result.auditLog)
    setForm({ title: result.incident.title, description: result.incident.description, severity: result.incident.severity })
  }, [incidentId])

  useEffect(() => {
    let active = true
    getIncident(incidentId)
      .then((result) => {
        if (!active) return
        setIncident(result.incident)
        setAuditLog(result.auditLog)
        setForm({ title: result.incident.title, description: result.incident.description, severity: result.incident.severity })
      })
      .catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load this incident.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [incidentId])

  useEffect(() => {
    if (user.role !== 'Admin') return
    let active = true
    listUsers().then((users) => {
      if (active) setEngineers(users.filter((candidate) => candidate.role === 'Engineer' && candidate.isActive))
    }).catch(() => { if (active) setEngineers([]) })
    return () => { active = false }
  }, [user.role])

  const incidentOwnerId = referenceId(incident?.createdBy)
  const assigneeId = referenceId(incident?.assignedTo)
  const canEdit = incident && (user.role === 'Admin' || (user.role === 'Engineer' && (incidentOwnerId === user.id || assigneeId === user.id)))
  const canAssign = user.role === 'Admin'
  const canComment = user.role === 'Admin' || canEdit
  const closed = incident?.status === 'Closed'

  async function runMutation(action) {
    setError('')
    setSaving(true)
    try {
      await action()
      await reload()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not save this incident change.'))
    } finally {
      setSaving(false)
    }
  }

  async function saveDetails(event) {
    event.preventDefault()
    await runMutation(() => updateIncident(incidentId, form))
  }

  if (loading) return <p className="mx-auto max-w-7xl px-6 py-20 text-sm text-slate-600">Loading incident…</p>
  if (!incident) return <section className="mx-auto max-w-7xl px-6 py-16"><p role="alert" className="text-rose-800">{error || 'Incident not found.'}</p><Link to="/incidents" className="mt-5 inline-block text-sm font-semibold text-emerald-800">Back to incidents</Link></section>

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 sm:px-10 lg:py-14">
      <Link to="/incidents" className="text-sm font-semibold text-emerald-800 hover:underline">← All incidents</Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="flex flex-wrap items-center gap-3"><SeverityBadge severity={incident.severity} /><StatusBadge status={incident.status} /><span className="text-xs text-slate-500">Updated {new Date(incident.updatedAt).toLocaleString()}</span></div>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em]">{incident.title}</h1>
          <p className="mt-3 text-sm text-slate-600">Created by {referenceName(incident.createdBy)} · Assigned to {referenceName(incident.assignedTo)}</p>
          {incident.resolvedAt && <p className="mt-2 text-xs text-slate-500">Resolved {new Date(incident.resolvedAt).toLocaleString()}</p>}
          {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

          {canEdit && !closed && <form onSubmit={saveDetails} className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold">Update incident</h2>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Title<input required minLength="5" maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={fieldClass} /></label>
              <label className="block text-sm font-medium text-slate-700">Description<textarea required minLength="10" maxLength="10000" rows="5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={fieldClass} /></label>
              <label className="block text-sm font-medium text-slate-700">Severity<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })} className={fieldClass}>{['P1', 'P2', 'P3', 'P4'].map((severity) => <option key={severity}>{severity}</option>)}</select></label>
            </div>
            <button disabled={saving} className="mt-5 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">Save changes</button>
          </form>}

          {!canEdit && <p className="mt-8 rounded-2xl bg-white p-5 text-sm text-slate-600">You can view this incident. Only Admins and its creator or assigned Engineer can update it.</p>}
          {canEdit && !closed && nextStatus[incident.status] && <div className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-6"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-900">Next lifecycle step</p><p className="mt-2 text-sm text-emerald-950">Move this incident to <strong>{nextStatus[incident.status]}</strong>.</p><button disabled={saving} onClick={() => runMutation(() => updateIncident(incidentId, { status: nextStatus[incident.status] }))} className="mt-4 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">Advance to {nextStatus[incident.status]}</button></div>}

          {canAssign && !closed && <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-semibold">Assignment</h2><p className="mt-1 text-sm text-slate-600">Only active Engineers can be assigned.</p><label className="mt-4 block text-sm font-medium text-slate-700">Assigned Engineer<select value={assigneeId || ''} onChange={(event) => runMutation(() => assignIncident(incidentId, event.target.value || null))} disabled={saving} className={fieldClass}><option value="">Unassigned</option>{engineers.map((engineer) => <option key={engineer.id} value={engineer.id}>{engineer.name} · {engineer.email}</option>)}</select></label></div>}
        </div>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">Append-only record</p>
          <h2 className="mt-2 text-xl font-semibold">Activity trail</h2>
          <ol className="mt-6 space-y-5">{auditLog.map((event) => <li key={event.id} className="relative border-l border-slate-200 pl-4"><span className="absolute -left-[5px] top-1 size-2 rounded-full bg-emerald-600" /><p className="text-sm font-semibold text-slate-900">{event.action.replace('incident.', '').replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-slate-500">{referenceName(event.actor)} · {new Date(event.timestamp).toLocaleString()}</p><p className="mt-2 break-words text-xs leading-5 text-slate-600">{event.before ? `${JSON.stringify(event.before)} → ` : ''}{JSON.stringify(event.after)}</p></li>)}</ol>
        </aside>
      </div>
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Incident comments</h2>
        <CommentList incidentId={incidentId} refreshKey={commentRefreshKey} />
        <CommentComposer
          incidentId={incidentId}
          disabled={!canComment}
          onCreated={() => setCommentRefreshKey((current) => current + 1)}
        />
      </section>
    </section>
  )
}
