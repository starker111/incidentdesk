import { useEffect, useState } from 'react'
import api, { getApiError } from '../api/http'

const roles = ['Admin', 'Engineer', 'Viewer']

export default function AdminUsersPage() {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/users').then(({ data }) => { if (active) setUsers(data.users) }).catch((requestError) => { if (active) { setError(getApiError(requestError, 'Could not load users.')); setUsers([]) } })
    return () => { active = false }
  }, [])

  async function updateRole(userId, role) {
    setSavingId(userId); setError('')
    try { const { data } = await api.patch(`/users/${userId}/role`, { role }); setUsers((current) => current.map((user) => user.id === userId ? data.user : user)) }
    catch (requestError) { setError(getApiError(requestError, 'Could not update the user role.')); try { const { data } = await api.get('/users'); setUsers(data.users) } catch { setUsers([]) } }
    finally { setSavingId(null) }
  }

  function RoleSelect({ user }) { return <label className="block text-xs font-semibold text-slate-700"><span className="sr-only">Role for {user.name}</span><select aria-label={`Role for ${user.name}`} value={user.role} disabled={savingId === user.id} onChange={(event) => updateRole(user.id, event.target.value)} className="field max-w-40 disabled:opacity-60">{roles.map((role) => <option key={role}>{role}</option>)}</select></label> }

  return <section className="page-wrap"><p className="page-eyebrow">Administration</p><h1 className="page-title">User access</h1><p className="page-description">Manage roles for people in your IncidentDesk workspace.</p>
    {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    <section className="surface mt-6 overflow-hidden" aria-label="Workspace users">
      {users === null ? <p role="status" className="animate-pulse p-6 text-sm text-slate-500">Loading users…</p> : users.length === 0 ? <div className="empty-state"><h3>No users found</h3><p>Workspace accounts will appear here after they are created.</p></div> : <>
        <div className="hidden md:block"><table className="w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50/70"><tr><th className="table-heading px-5 py-3">User</th><th className="table-heading px-5 py-3">Role</th><th className="table-heading px-5 py-3">Joined</th></tr></thead><tbody className="divide-y divide-slate-100">{users.map((user) => <tr key={user.id} className="hover:bg-slate-50"><td className="px-5 py-3"><span className="block text-[13px] font-semibold text-slate-900">{user.name}</span><span className="mt-1 block text-xs text-slate-500">{user.email}</span></td><td className="px-5 py-3"><RoleSelect user={user}/></td><td className="px-5 py-3 text-xs text-slate-600">{new Date(user.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>
        <ul className="divide-y divide-slate-100 md:hidden">{users.map((user) => <li key={user.id} className="flex items-center justify-between gap-4 p-4"><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-slate-900">{user.name}</p><p className="mt-1 truncate text-xs text-slate-500">{user.email}</p><p className="mt-1 text-[10px] text-slate-400">Joined {new Date(user.createdAt).toLocaleDateString()}</p></div><RoleSelect user={user}/></li>)}</ul>
      </>}
    </section>
    <p className="mt-3 text-[11px] text-slate-500">Role changes take effect on the next authenticated request. The API protects the last remaining Admin.</p>
  </section>
}
