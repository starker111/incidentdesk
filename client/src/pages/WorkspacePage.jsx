import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export default function WorkspacePage() {
  const { user } = useAuth()
  return (
    <section className="mx-auto max-w-7xl px-6 py-12 sm:px-10 lg:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Your workspace</p>
      <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-4xl font-semibold tracking-[-0.04em]">Welcome, {user.name.split(' ')[0]}.</h1><p className="mt-3 text-slate-600">Your account is ready. Incident response tools will appear here as the next features are added.</p></div>
        <span className="w-fit rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">{user.role} access</span>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-3xl bg-slate-950 p-7 text-white sm:p-9"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">IncidentDesk account</p><h2 className="mt-4 text-2xl font-semibold">{user.name}</h2><p className="mt-2 text-sm text-slate-300">{user.email}</p><p className="mt-8 max-w-lg text-sm leading-6 text-slate-300">Your role controls which response tools are available. Contact an Admin if you need a different access level.</p></article>
        <article className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-9"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Response workspace</p><h2 className="mt-4 text-xl font-semibold">Manage incident lifecycle</h2><p className="mt-3 text-sm leading-6 text-slate-600">Review response status, incident ownership, and the append-only activity trail.</p><Link to="/dashboard" className="mt-6 inline-flex rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Open dashboard</Link><Link to="/incidents" className="ml-2 mt-6 inline-flex rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Open incidents</Link>{user.role === 'Admin' && <Link to="/admin/users" className="ml-2 mt-6 inline-flex rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Manage users</Link>}</article>
      </div>
    </section>
  )
}
