import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError } from '../../api/http'
import { createIncident } from './incidentApi'

const fieldClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100'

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
    <section className="mx-auto max-w-3xl px-6 py-12 sm:px-10 lg:py-16">
      <Link to="/incidents" className="text-sm font-semibold text-emerald-800 hover:underline">← Back to incidents</Link>
      <div className="mt-7 rounded-[2rem] border border-slate-200 bg-white p-7 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">New response</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Create an incident</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">The API records you as the creator and opens the incident in Open status.</p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block text-sm font-medium text-slate-700">Title<input required minLength="5" maxLength="160" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Description<textarea required minLength="10" maxLength="10000" rows="5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Severity<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })} className={fieldClass}>{['P1', 'P2', 'P3', 'P4'].map((severity) => <option key={severity}>{severity}</option>)}</select></label>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
          <button disabled={submitting} className="rounded-xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{submitting ? 'Creating…' : 'Create incident'}</button>
        </form>
      </div>
    </section>
  )
}
