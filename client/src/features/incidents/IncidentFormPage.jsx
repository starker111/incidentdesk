import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError } from '../../api/http'
import { createIncident } from './incidentApi'

const fieldClass = 'field mt-1.5'

export default function IncidentFormPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', severity: 'P2' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const incident = await createIncident(form)
      navigate(`/incidents/${incident.id}`)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not create the incident.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-wrap max-w-4xl">
      <Link to="/incidents" className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">← Back to incidents</Link>
      <div className="mt-5"><p className="page-eyebrow">New response</p><h1 className="page-title">Create an incident</h1><p className="page-description">Capture the issue and set an initial priority. New incidents start in Open.</p></div>
      <div className="surface mt-5 p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
          <label className="block text-xs font-semibold text-slate-700">Title<span className="ml-1 text-rose-700">*</span><input required minLength="5" maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={fieldClass} placeholder="e.g. Payment API returning errors" /><span className="mt-1 block text-[11px] font-normal text-slate-500">Use a short summary that responders can scan.</span></label>
          <label className="block text-xs font-semibold text-slate-700">Description<span className="ml-1 text-rose-700">*</span><textarea required minLength="10" maxLength="10000" rows="6" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={fieldClass} placeholder="What is affected, and what have you observed?" /><span className="mt-1 block text-[11px] font-normal text-slate-500">Include impact and any useful context for the response team.</span></label>
          <label className="block max-w-xs text-xs font-semibold text-slate-700">Priority<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })} className={fieldClass}>{['P1', 'P2', 'P3', 'P4'].map((severity) => <option key={severity}>{severity}</option>)}</select><span className="mt-1 block text-[11px] font-normal text-slate-500">P1 is the highest severity.</span></label>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"><Link to="/incidents" className="button button-quiet">Cancel</Link><button disabled={submitting} className="button button-primary disabled:cursor-wait disabled:opacity-60">{submitting ? 'Creating…' : 'Create incident'}</button></div>
        </form>
      </div>
    </section>
  )
}
