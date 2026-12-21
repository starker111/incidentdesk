const mongoose = require('mongoose')
const IncidentDefault = require('../incidents/incident.model')
const AuditLogDefault = require('../incidents/auditLog.model')
const CommentDefault = require('./comment.model')
const { httpError } = require('../../utils/httpError')

const MAX_PAGE_SIZE = 100

function actorId(actor) {
  return String(actor.id || actor._id)
}

function assertCanComment(incident, actor) {
  if (actor.role === 'Admin') return
  if (actor.role !== 'Engineer') {
    throw httpError(403, 'FORBIDDEN', 'Viewers have read-only access to incidents.')
  }
  const userId = actorId(actor)
  if (String(incident.createdBy) !== userId && String(incident.assignedTo || '') !== userId) {
    throw httpError(403, 'FORBIDDEN', 'Engineers can comment on incidents they created or were assigned.')
  }
}

function serializeComment(comment) {
  return {
    id: String(comment._id),
    incident: String(comment.incident),
    author: {
      id: String(comment.author._id || comment.author.id),
      name: comment.author.name,
      email: comment.author.email,
      role: comment.author.role,
    },
    body: comment.body,
    createdAt: comment.createdAt,
  }
}

function createCommentsService({
  CommentModel = CommentDefault,
  IncidentModel = IncidentDefault,
  AuditLogModel = AuditLogDefault,
  startSession = () => mongoose.startSession(),
} = {}) {
  async function ensureModels() {
    await Promise.all([CommentModel.init(), IncidentModel.init(), AuditLogModel.init()])
  }

  async function list(incidentId, query = {}) {
    if (!mongoose.isValidObjectId(incidentId)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Incident ID is invalid.')
    }
    const page = query.page === undefined ? 1 : Number(query.page)
    const limit = query.limit === undefined ? 50 : Number(query.limit)
    if (!Number.isInteger(page) || page < 1 ||
        !Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
      throw httpError(400, 'VALIDATION_ERROR', `Page must be positive and limit must be between 1 and ${MAX_PAGE_SIZE}.`)
    }

    const incidentExists = await IncidentModel.exists({ _id: incidentId })
    if (!incidentExists) throw httpError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.')
    const filter = { incident: incidentId }
    const [comments, total] = await Promise.all([
      CommentModel.find(filter)
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('author', 'name email role'),
      CommentModel.countDocuments(filter),
    ])
    return {
      comments: comments.map(serializeComment),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }
  }

  async function create(incidentId, input, actor) {
    if (!mongoose.isValidObjectId(incidentId)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Incident ID is invalid.')
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw httpError(400, 'VALIDATION_ERROR', 'A JSON object is required.')
    }
    const unknown = Object.keys(input).filter((key) => key !== 'body')
    if (unknown.length) throw httpError(400, 'VALIDATION_ERROR', `Field '${unknown[0]}' cannot be set on a comment.`)
    if (typeof input.body !== 'string' || input.body.trim().length < 1 || input.body.trim().length > 5000) {
      throw httpError(400, 'VALIDATION_ERROR', 'Comment must be between 1 and 5000 characters.')
    }

    await ensureModels()
    const session = await startSession()
    let created
    try {
      await session.withTransaction(async () => {
        const incident = await IncidentModel.findById(incidentId).session(session)
        if (!incident) throw httpError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.')
        assertCanComment(incident, actor)

        const comment = new CommentModel({
          incident: incident._id,
          author: actorId(actor),
          body: input.body.trim(),
        })
        await comment.save({ session })

        const auditEvent = new AuditLogModel({
          incident: incident._id,
          actor: actorId(actor),
          action: 'incident.comment_added',
          before: null,
          after: { commentId: String(comment._id) },
        })
        await auditEvent.save({ session })
        created = comment
      }, {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      })
    } finally {
      await session.endSession()
    }

    const populated = await CommentModel.findById(created._id).populate('author', 'name email role')
    return serializeComment(populated)
  }

  return { list, create }
}

module.exports = { createCommentsService }
