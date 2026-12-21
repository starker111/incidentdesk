import { useEffect, useState } from 'react'
import { getApiError } from '../../api/http'
import { listIncidentComments } from '../incidents/incidentApi'

export default function CommentList({ incidentId, refreshKey }) {
  const [comments, setComments] = useState([])
  const [pagination, setPagination] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadPage(page, append = false) {
    setError('')
    try {
      const result = await listIncidentComments(incidentId, page)
      setComments((current) => append ? [...current, ...result.comments] : result.comments)
      setPagination(result.pagination)
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not load incident comments.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    listIncidentComments(incidentId, 1)
      .then((result) => {
        if (!active) return
        setError('')
        setComments(result.comments)
        setPagination(result.pagination)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load incident comments.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [incidentId, refreshKey])

  return (
    <div className="mt-5">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {loading && <p className="py-4 text-sm text-slate-500">Loading comments…</p>}
      {!loading && !error && comments.length === 0 && <p className="py-4 text-sm text-slate-500">No comments yet.</p>}
      <ol className="space-y-4">
        {comments.map((comment) => (
          <li key={comment.id} className="rounded-2xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">{comment.author.name}</p>
              <time className="text-xs text-slate-500" dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{comment.body}</p>
          </li>
        ))}
      </ol>
      {pagination && pagination.page < pagination.pages && (
        <button type="button" onClick={() => loadPage(pagination.page + 1, true)} className="mt-4 text-sm font-semibold text-emerald-800 hover:underline">
          Load older comments
        </button>
      )}
    </div>
  )
}
