import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getApiError } from '../api/http'

const statuses = ['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']
const severities = ['P1', 'P2', 'P3', 'P4']

function SummaryCard({ label, value, detail }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{detail}</p>
    </article>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/incidents/summary')
      .then(({ data }) => { if (active) setSummary(data.summary) })
      .catch((requestError) => { if (active) setError(getApiError(requestError, 'Could not load incident overview.')) })
    return () => { active = false }
  }, [])

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 sm:px-10 lg:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Operations overview</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">Incident dashboard</h1>
          <p className="mt-3 text-sm text-slate-600">A live summary of incident volume, status, and active severity.</p>
        </div>
        <Link to="/incidents" className="w-fit rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">View incidents</Link>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {!summary && !error && <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-slate-600">Loading incident summary…</p>}
      {summary && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="All incidents" value={summary.total} detail={`${summary.closed} closed`} />
            <SummaryCard label="Active response" value={summary.active} detail="Open, acknowledged, or in progress" />
            <SummaryCard label="Resolved" value={summary.resolved} detail="Awaiting closure or completed" />
            <SummaryCard label="Critical active" value={summary.openBySeverity.P1} detail="P1 incidents not yet resolved" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Lifecycle status</h2>
              <ul className="mt-5 space-y-4">
                {statuses.map((status) => (
                  <li key={status} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-slate-600">{status}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-900">{summary.statusCounts[status]}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Active incidents by severity</h2>
              <ul className="mt-5 space-y-4">
                {severities.map((severity) => (
                  <li key={severity} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-slate-600">{severity}</span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-900">{summary.openBySeverity[severity]}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </section>
  )
}
