import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { getApiError } from '../api/http'

export default function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const notice = location.state?.notice

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(form)
      navigate(location.state?.from?.pathname || '/workspace', { replace: true })
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to log in right now.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-110px)] place-items-center px-4 py-12 sm:px-8">
      <div className="surface w-full max-w-[420px] p-6 sm:p-8">
        <span className="brand-mark">ID</span>
        <p className="page-eyebrow mt-6">Incident operations</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Log in to your IncidentDesk workspace.</p>
        {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-xs font-semibold text-slate-700">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="field mt-1.5" /></label>
          <label className="block text-xs font-semibold text-slate-700">Password<span className="relative mt-1.5 block"><input required type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="field pr-16" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100">{showPassword ? 'Hide' : 'Show'}</button></span></label>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
          <button disabled={submitting} className="button button-primary mt-1 w-full disabled:cursor-wait disabled:opacity-60">{submitting ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">New to IncidentDesk? <Link to="/register" className="font-semibold text-emerald-800 hover:underline">Create an account</Link></p>
      </div>
    </section>
  )
}
