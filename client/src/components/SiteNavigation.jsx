import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const itemClass = ({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`

function Brand() {
  return <Link to="/dashboard" className="flex items-center gap-3" aria-label="IncidentDesk overview"><span className="brand-mark">ID</span><span className="font-semibold tracking-tight text-slate-950">IncidentDesk</span></Link>
}

function UserIdentity({ user }) {
  return <div className="flex min-w-0 items-center gap-3"><span className="avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span><span className="mt-0.5 block text-xs text-slate-500">{user.role}</span></span></div>
}

export default function SiteNavigation() {
  const { user, loading, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    setOpen(false)
    navigate('/login', { replace: true })
  }

  if (loading) return null
  if (!user) return <header className="public-header"><div className="public-header-inner"><Link to="/" className="flex items-center gap-3"><span className="brand-mark">ID</span><span className="font-semibold tracking-tight">IncidentDesk</span></Link><nav aria-label="Account navigation" className="flex items-center gap-2"><Link className="button button-quiet" to="/login">Log in</Link><Link className="button button-primary" to="/register">Create account</Link></nav></div></header>

  return <>
    <header className="mobile-header"><button className="icon-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button><Brand/><button className="avatar" aria-label={`${user.name}, ${user.role}`}>{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</button></header>
    {open && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside className={`app-sidebar ${open ? 'app-sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand/></div>
      <p className="sidebar-label">Workspace</p>
      <nav aria-label="Main navigation" className="sidebar-nav">
        <NavLink to="/dashboard" className={itemClass} onClick={() => setOpen(false)}><span aria-hidden="true">◫</span>Overview</NavLink>
        <NavLink to="/incidents" className={itemClass} onClick={() => setOpen(false)}><span aria-hidden="true">◎</span>Incidents</NavLink>
        <NavLink to="/workspace" className={itemClass} onClick={() => setOpen(false)}><span aria-hidden="true">⌂</span>My workspace</NavLink>
        {user.role === 'Admin' && <NavLink to="/admin/users" className={itemClass} onClick={() => setOpen(false)}><span aria-hidden="true">♙</span>User access</NavLink>}
      </nav>
      <div className="sidebar-bottom"><UserIdentity user={user}/><button type="button" onClick={handleLogout} className="button button-quiet w-full justify-start">↪ <span>Log out</span></button></div>
    </aside>
  </>
}
