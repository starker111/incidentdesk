import { useEffect, useState } from 'react'
import api, { getApiError } from '../api/http'

const roles = ['Admin', 'Engineer', 'Viewer']

export default function AdminUsersPage() {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/users')
      .then(({ data }) => { if (active) setUsers(data.users) })
      .catch((requestError) => {
        if (!active) return
        setError(getApiError(requestError, 'Could not load users.'))
        setUsers([])
      })
    return () => { active = false }
  }, [])

  async function updateRole(userId, role) {
    setSavingId(userId)
    setError('')
    try {
      const { data } = await api.patch(`/users/${userId}/role`, { role })
      setUsers((current) => current.map((user) => user.id === userId ? data.user : user))
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not update the user role.'))
      try {
        const { data } = await api.get('/users')
        setUsers(data.users)
      } catch {
        setUsers([])
      }
    } finally {
      setSavingId(null)
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 sm:px-10 lg:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Admin workspace</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">User access</h1>
      <p className="mt-3 text-sm text-slate-600">Review accounts and assign the access level each teammate needs.</p>
      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white">
        {users === null ? <p className="p-6 text-sm text-slate-600">Loading users…</p> : users.length === 0 ? <p className="p-6 text-sm text-slate-600">No users found.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-6 py-4 font-semibold">User</th><th className="px-6 py-4 font-semibold">Role</th><th className="px-6 py-4 font-semibold">Joined</th></tr></thead><tbody className="divide-y divide-slate-100">{users.map((user) => <tr key={user.id}><td className="px-6 py-4"><span className="block font-semibold text-slate-900">{user.name}</span><span className="mt-1 block text-xs text-slate-500">{user.email}</span></td><td className="px-6 py-4"><label className="sr-only" htmlFor={`role-${user.id}`}>Role for {user.name}</label><select id={`role-${user.id}`} value={user.role} disabled={savingId === user.id} onChange={(event) => updateRole(user.id, event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:opacity-60">{roles.map((role) => <option key={role}>{role}</option>)}</select></td><td className="px-6 py-4 text-slate-600">{new Date(user.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>
        )}
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">The API protects this page and prevents demoting the last remaining Admin.</p>
    </section>
  )
}
