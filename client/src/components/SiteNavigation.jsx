import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const navClass = ({ isActive }) => `rounded-full px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-slate-100 text-slate-950' : 'text-slate-600 hover:text-slate-950'}`

export default function SiteNavigation() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-[#f4f5f2]/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="IncidentDesk home">
          <span className="grid size-9 place-items-center rounded-xl bg-slate-950 text-xs font-bold text-white">ID</span>
          <span className="font-semibold tracking-tight">IncidentDesk</span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1">
          <NavLink to="/" end className={navClass}>Home</NavLink>
          {!loading && user && <NavLink to="/workspace" className={navClass}>Workspace</NavLink>}
          {!loading && user && <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>}
          {!loading && user && <NavLink to="/incidents" className={navClass}>Incidents</NavLink>}
          {!loading && user?.role === 'Admin' && <NavLink to="/admin/users" className={navClass}>Users</NavLink>}
          {!loading && (user ? (
            <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
              <span className="hidden text-right sm:block">
                <span className="block text-xs font-semibold text-slate-800">{user.name}</span>
                <span className="block text-[10px] text-slate-500">{user.role}</span>
              </span>
              <button type="button" onClick={handleLogout} className="rounded-full border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white">Log out</button>
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-1 border-l border-slate-200 pl-3">
              <Link to="/login" className="rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-950">Log in</Link>
              <Link to="/register" className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Create account</Link>
            </div>
          ))}
        </nav>
      </div>
    </header>
  )
}
