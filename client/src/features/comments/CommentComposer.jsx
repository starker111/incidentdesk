import { useState } from 'react'
import { createIncidentComment } from '../incidents/incidentApi'
import { getApiError } from '../../api/http'

export default function CommentComposer({ incidentId, disabled, onCreated }) {
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await createIncidentComment(incidentId, body)
      setBody('')
      onCreated()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not add this comment.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (disabled) return <p className="mt-5 text-sm text-slate-500">Comments are read-only for your role or incident access.</p>

  return (
    <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-200 pt-5">
      <label htmlFor="incident-comment" className="block text-sm font-semibold text-slate-800">Add a comment</label>
      <textarea
        id="incident-comment"
        required
        maxLength={5000}
        rows={3}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className="field mt-2 min-h-24 resize-y"
        placeholder="Share an investigation update…"
      />
      {error && <p role="alert" className="mt-2 text-sm text-rose-800">{error}</p>}
      <button disabled={submitting || !body.trim()} className="button button-primary mt-3 disabled:cursor-not-allowed disabled:opacity-50">
        {submitting ? 'Posting…' : 'Post comment'}
      </button>
    </form>
  )
}
