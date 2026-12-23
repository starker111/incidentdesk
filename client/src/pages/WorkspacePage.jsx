import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export default function WorkspacePage() {
  const { user } = useAuth()
  return <section className="page-wrap"><p className="page-eyebrow">Account</p><h1 className="page-title">My workspace</h1><p className="page-description">Your IncidentDesk identity and access level.</p>
    <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(250px,.7fr)]"><section className="surface p-5 sm:p-6"><h2 className="text-sm font-semibold text-slate-900">Profile</h2><dl className="mt-3"><div className="border-b border-slate-100 py-3"><dt className="text-[11px] text-slate-500">Name</dt><dd className="mt-1 text-sm font-medium text-slate-800">{user.name}</dd></div><div className="border-b border-slate-100 py-3"><dt className="text-[11px] text-slate-500">Email</dt><dd className="mt-1 break-all text-sm font-medium text-slate-800">{user.email}</dd></div><div className="py-3"><dt className="text-[11px] text-slate-500">Role</dt><dd className="mt-1"><span className="badge badge-status">{user.role}</span></dd></div></dl><p className="mt-3 text-xs leading-5 text-slate-500">Your role determines which incident actions are available. Ask an Admin if your access needs to change.</p></section>
      <section className="surface p-5 sm:p-6"><h2 className="text-sm font-semibold text-slate-900">Response workspace</h2><p className="mt-2 text-xs leading-5 text-slate-600">Open the live overview or browse the incident queue.</p><div className="mt-5 grid gap-2"><Link className="button button-primary justify-between" to="/dashboard">Open overview <span aria-hidden="true">→</span></Link><Link className="button button-quiet justify-between" to="/incidents">Browse incidents <span aria-hidden="true">→</span></Link>{user.role === 'Admin' && <Link className="button button-quiet justify-between" to="/admin/users">Manage user access <span aria-hidden="true">→</span></Link>}</div></section>
    </div>
  </section>
}
