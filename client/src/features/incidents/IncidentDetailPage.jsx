import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { getApiError } from '../../api/http'
import { assignIncident, getIncident, listUsers, updateIncident } from './incidentApi'
import { SeverityBadge, StatusBadge } from './IncidentBadges'
import { referenceName } from './referenceName'
import CommentComposer from '../comments/CommentComposer'
import CommentList from '../comments/CommentList'

const nextStatus = { Open: 'Acknowledged', Acknowledged: 'In Progress', 'In Progress': 'Resolved', Resolved: 'Closed', Closed: null }
const fieldClass = 'field mt-1.5'

function referenceId(reference) {
  if (typeof reference === 'string' || typeof reference === 'number') return String(reference)
  if (!reference || typeof reference !== 'object') return null
  const id = reference.id ?? reference._id
  return id == null ? null : String(id)
}

function Property({ label, children }) { return <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="text-right text-xs font-medium text-slate-800">{children}</dd></div> }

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
    getIncident(incidentId).then((result) => {
      if (!active) return
      setIncident(result.incident)
      setAuditLog(result.auditLog)
      setForm({ title: result.incident.title, description: result.incident.description, severity: result.incident.severity })
    }).catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load this incident.')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [incidentId])

  useEffect(() => {
    if (user.role !== 'Admin') return
    let active = true
    listUsers().then((users) => { if (active) setEngineers(users.filter((candidate) => candidate.role === 'Engineer' && candidate.isActive)) }).catch(() => { if (active) setEngineers([]) })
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
    try { await action(); await reload() }
    catch (requestError) { setError(getApiError(requestError, 'Could not save this incident change.')) }
    finally { setSaving(false) }
  }

  async function saveDetails(event) { event.preventDefault(); await runMutation(() => updateIncident(incidentId, form)) }
  async function advanceStatus() {
    const target = nextStatus[incident.status]
    if (target === 'Closed' && !window.confirm('Close this incident? Closed incidents cannot be edited or reopened.')) return
    await runMutation(() => updateIncident(incidentId, { status: target }))
  }

  if (loading) return <div className="page-wrap"><div role="status" className="surface animate-pulse p-8 text-sm text-slate-500">Loading incident…</div></div>
  if (!incident) return <section className="page-wrap"><p role="alert" className="text-sm text-rose-800">{error || 'Incident not found.'}</p><Link to="/incidents" className="button button-quiet mt-4">← Back to incidents</Link></section>

  return <section className="page-wrap">
    <Link to="/incidents" className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">← All incidents</Link>
    <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-semibold tracking-wide text-slate-400">INC-{String(incident.id).slice(-6).toUpperCase()}</span><SeverityBadge severity={incident.severity}/><StatusBadge status={incident.status}/></div>
        <h1 className="mt-3 break-words text-[clamp(25px,4vw,34px)] font-semibold leading-tight tracking-[-.04em] text-slate-900">{incident.title}</h1>
        <p className="mt-2 text-xs text-slate-500">Created by {referenceName(incident.createdBy)} · Assigned to {referenceName(incident.assignedTo)}</p>
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

        <section className="surface mt-5 p-5 sm:p-6"><h2 className="text-sm font-semibold text-slate-900">Description</h2><p className="mt-3 whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-600">{incident.description}</p></section>

        {canEdit && !closed && <form onSubmit={saveDetails} className="surface mt-4 p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">Update incident</h2><p className="mt-1 text-xs text-slate-500">Edit the title, description, or priority.</p></div><button disabled={saving} className="button button-primary">{saving ? 'Saving…' : 'Save changes'}</button></div><div className="mt-4 grid gap-4"><label className="text-xs font-semibold text-slate-700">Title<input required minLength="5" maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={fieldClass}/></label><label className="text-xs font-semibold text-slate-700">Description<textarea required minLength="10" maxLength="10000" rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={fieldClass}/></label><label className="max-w-[220px] text-xs font-semibold text-slate-700">Priority<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })} className={fieldClass}>{['P1', 'P2', 'P3', 'P4'].map((severity) => <option key={severity}>{severity}</option>)}</select></label></div></form>}
        {!canEdit && <p className="surface mt-4 px-4 py-3 text-xs text-slate-600">Read only · Admins and the incident creator or assigned Engineer can make updates.</p>}

        <section className="surface mt-4 p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">Response activity</h2><p className="mt-1 text-xs text-slate-500">Append only history of changes to this incident.</p></div>{canEdit && !closed && nextStatus[incident.status] && <button disabled={saving} onClick={advanceStatus} className="button button-primary">{saving ? 'Updating…' : `Advance to ${nextStatus[incident.status]}`}</button>}</div>
          {auditLog.length === 0 ? <p className="mt-5 text-xs text-slate-500">No activity recorded yet.</p> : <ol className="mt-5 space-y-0">{auditLog.map((event) => <li key={event.id} className="relative border-l border-slate-200 pb-5 pl-5 last:border-0 last:pb-0"><span className="absolute -left-[5px] top-1 size-2 rounded-full border border-white bg-indigo-500"/><p className="text-xs font-semibold capitalize text-slate-800">{event.action.replace('incident.', '').replaceAll('_', ' ')}</p><p className="mt-1 text-[11px] text-slate-500">{referenceName(event.actor)} · <time dateTime={event.timestamp}>{new Date(event.timestamp).toLocaleString()}</time></p>{(event.before || event.after) && <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-slate-50 p-2.5 text-[10px] leading-4 text-slate-600">{event.before ? `${JSON.stringify(event.before)} → ` : ''}{JSON.stringify(event.after)}</pre>}</li>)}</ol>}</section>
        <section className="surface mt-4 p-5 sm:p-6"><h2 className="text-sm font-semibold text-slate-900">Comments</h2><p className="mt-1 text-xs text-slate-500">Discussion and investigation notes.</p><CommentList incidentId={incidentId} refreshKey={commentRefreshKey}/><CommentComposer incidentId={incidentId} disabled={!canComment} onCreated={() => setCommentRefreshKey((current) => current + 1)}/></section>
      </div>
      <aside className="surface p-5"><h2 className="text-sm font-semibold text-slate-900">Properties</h2><dl className="mt-2"><Property label="Status"><StatusBadge status={incident.status}/></Property><Property label="Priority"><SeverityBadge severity={incident.severity}/></Property><Property label="Assignee">{referenceName(incident.assignedTo)}</Property><Property label="Created">{new Date(incident.createdAt).toLocaleDateString()}</Property><Property label="Last updated">{new Date(incident.updatedAt).toLocaleDateString()}</Property>{incident.resolvedAt && <Property label="Resolved">{new Date(incident.resolvedAt).toLocaleDateString()}</Property>}</dl>
        {canAssign && !closed && <div className="mt-4 border-t border-slate-100 pt-4"><label className="text-xs font-semibold text-slate-700">Assign to Engineer<select value={assigneeId || ''} onChange={(event) => runMutation(() => assignIncident(incidentId, event.target.value || null))} disabled={saving} className={fieldClass}><option value="">Unassigned</option>{engineers.map((engineer) => <option key={engineer.id} value={engineer.id}>{engineer.name} · {engineer.email}</option>)}</select></label><p className="mt-2 text-[10px] text-slate-500">Only active Engineers can be assigned.</p></div>}
      </aside>
    </div>
  </section>
}
