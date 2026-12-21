const mongoose = require('mongoose')
const IncidentDefault = require('./incident.model')
const AuditLogDefault = require('./auditLog.model')
const UserDefault = require('../users/user.model')
const { httpError } = require('../../utils/httpError')

const transitions = {
  Open: 'Acknowledged',
  Acknowledged: 'In Progress',
  'In Progress': 'Resolved',
  Resolved: 'Closed',
  Closed: null,
}

function toId(value) {
  if (!value) return null
  return String(value._id || value.id || value)
}

function reference(value) {
  if (!value) return null
  if (typeof value === 'object' && (value.name || value.email)) {
    return { id: toId(value), name: value.name, email: value.email, role: value.role }
  }
  return toId(value)
}

function incidentDto(incident) {
  return {
    id: toId(incident),
    title: incident.title,
    description: incident.description,
    severity: incident.severity,
    status: incident.status,
    createdBy: reference(incident.createdBy),
    assignedTo: reference(incident.assignedTo),
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
    resolvedAt: incident.resolvedAt || null,
  }
}

function validateObject(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'VALIDATION_ERROR', 'A JSON object is required.')
  }
}

function validateTitle(title) {
  if (typeof title !== 'string' || title.trim().length < 5 || title.trim().length > 160) {
    throw httpError(400, 'VALIDATION_ERROR', 'Title must be between 5 and 160 characters.')
  }
  return title.trim()
}

function validateDescription(description) {
  if (typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 10000) {
    throw httpError(400, 'VALIDATION_ERROR', 'Description must be between 10 and 10000 characters.')
  }
  return description.trim()
}

function assertObjectId(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'VALIDATION_ERROR', 'Incident ID is invalid.')
}

function assertUpdatePermission(incident, actor) {
  if (actor.role === 'Admin') return
  if (actor.role !== 'Engineer') {
    throw httpError(403, 'FORBIDDEN', 'Viewers have read-only access to incidents.')
  }
  if (toId(incident.createdBy) !== actor.id && toId(incident.assignedTo) !== actor.id) {
    throw httpError(403, 'FORBIDDEN', 'Engineers can update incidents they created or were assigned.')
  }
}

function snapshot(incident) {
  return {
    title: incident.title,
    description: incident.description,
    severity: incident.severity,
    status: incident.status,
    createdBy: toId(incident.createdBy),
    assignedTo: toId(incident.assignedTo),
    resolvedAt: incident.resolvedAt || null,
  }
}

function createIncidentsService({
  IncidentModel = IncidentDefault,
  AuditLogModel = AuditLogDefault,
  UserModel = UserDefault,
  startSession = () => mongoose.startSession(),
} = {}) {
  async function ensureModels() {
    await Promise.all([IncidentModel.init(), AuditLogModel.init()])
  }

  async function appendAudit(session, incident, actorId, action, before, after) {
    const event = new AuditLogModel({
      incident: incident._id,
      actor: actorId,
      action,
      before,
      after,
    })
    await event.save({ session })
  }

  async function create(input, actor) {
    validateObject(input)
    const allowedFields = new Set(['title', 'description', 'severity'])
    const unknown = Object.keys(input).filter((key) => !allowedFields.has(key))
    if (unknown.length) throw httpError(400, 'VALIDATION_ERROR', `Field '${unknown[0]}' cannot be set when creating an incident.`)

    const title = validateTitle(input.title)
    const description = validateDescription(input.description)
    if (!IncidentDefault.severities.includes(input.severity)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Severity must be P1, P2, P3, or P4.')
    }

    await ensureModels()
    const session = await startSession()
    let created
    try {
      await session.withTransaction(async () => {
        const incident = new IncidentModel({
          title,
          description,
          severity: input.severity,
          status: 'Open',
          createdBy: actor.id,
          assignedTo: null,
          resolvedAt: null,
        })
        await incident.save({ session })
        await appendAudit(session, incident, actor.id, 'incident.created', null, snapshot(incident))
        created = incident
      }, {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      })
    } finally {
      await session.endSession()
    }
    return incidentDto(created)
  }

  async function list() {
    const incidents = await IncidentModel.find()
      .sort({ updatedAt: -1 })
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
    return incidents.map(incidentDto)
  }

  async function getSummary() {
    const [total, statusRows, severityRows] = await Promise.all([
      IncidentModel.countDocuments(),
      IncidentModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      IncidentModel.aggregate([
        { $match: { status: { $nin: ['Resolved', 'Closed'] } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
    ])
    const statusCounts = Object.fromEntries(IncidentDefault.statuses.map((status) => [status, 0]))
    const openBySeverity = Object.fromEntries(IncidentDefault.severities.map((severity) => [severity, 0]))
    for (const row of statusRows) statusCounts[row._id] = row.count
    for (const row of severityRows) openBySeverity[row._id] = row.count

    return {
      total,
      active: total - statusCounts.Resolved - statusCounts.Closed,
      resolved: statusCounts.Resolved,
      closed: statusCounts.Closed,
      statusCounts,
      openBySeverity,
    }
  }

  async function getById(id) {
    assertObjectId(id)
    const incident = await IncidentModel.findById(id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
    if (!incident) throw httpError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.')

    const auditLog = await AuditLogModel.find({ incident: incident._id })
      .sort({ timestamp: 1 })
      .populate('actor', 'name email role')
    return {
      incident: incidentDto(incident),
      auditLog: auditLog.map((event) => ({
        id: String(event._id),
        incident: String(event.incident),
        actor: reference(event.actor),
        action: event.action,
        timestamp: event.timestamp,
        before: event.before,
        after: event.after,
      })),
    }
  }

  async function update(id, input, actor) {
    assertObjectId(id)
    validateObject(input)
    const allowedFields = new Set(['title', 'description', 'severity', 'status'])
    const unknown = Object.keys(input).filter((key) => !allowedFields.has(key))
    if (unknown.length) throw httpError(400, 'VALIDATION_ERROR', `Field '${unknown[0]}' cannot be updated here.`)
    if (Object.keys(input).length === 0) throw httpError(400, 'VALIDATION_ERROR', 'At least one incident field must be supplied.')

    await ensureModels()
    const session = await startSession()
    let updated
    try {
      await session.withTransaction(async () => {
        const incident = await IncidentModel.findById(id).session(session)
        if (!incident) throw httpError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.')
        assertUpdatePermission(incident, actor)
        if (incident.status === 'Closed') throw httpError(409, 'INCIDENT_CLOSED', 'Closed incidents cannot be changed.')

        const contentBefore = {}
        const contentAfter = {}
        const auditEvents = []

        if (Object.hasOwn(input, 'title')) {
          const title = validateTitle(input.title)
          if (title !== incident.title) {
            contentBefore.title = incident.title
            contentAfter.title = incident.title = title
          }
        }
        if (Object.hasOwn(input, 'description')) {
          const description = validateDescription(input.description)
          if (description !== incident.description) {
            contentBefore.description = incident.description
            contentAfter.description = incident.description = description
          }
        }
        if (Object.hasOwn(input, 'severity')) {
          if (!IncidentDefault.severities.includes(input.severity)) {
            throw httpError(400, 'VALIDATION_ERROR', 'Severity must be P1, P2, P3, or P4.')
          }
          if (input.severity !== incident.severity) {
            auditEvents.push({
              action: 'incident.severity_changed',
              before: { severity: incident.severity },
              after: { severity: input.severity },
            })
            incident.severity = input.severity
          }
        }
        if (Object.hasOwn(input, 'status')) {
          if (!IncidentDefault.statuses.includes(input.status)) {
            throw httpError(400, 'VALIDATION_ERROR', 'Status must be Open, Acknowledged, In Progress, Resolved, or Closed.')
          }
          if (input.status !== incident.status) {
            if (transitions[incident.status] !== input.status) {
              throw httpError(409, 'INVALID_STATUS_TRANSITION', `Status cannot move from '${incident.status}' to '${input.status}'.`)
            }
            const before = { status: incident.status }
            incident.status = input.status
            if (input.status === 'Resolved') incident.resolvedAt = new Date()
            const after = { status: incident.status }
            if (input.status === 'Resolved') after.resolvedAt = incident.resolvedAt
            auditEvents.push({ action: 'incident.status_changed', before, after })
          }
        }

        if (Object.keys(contentBefore).length) {
          auditEvents.unshift({ action: 'incident.updated', before: contentBefore, after: contentAfter })
        }
        if (!auditEvents.length) {
          updated = incident
          return
        }

        await incident.save({ session })
        for (const event of auditEvents) {
          await appendAudit(session, incident, actor.id, event.action, event.before, event.after)
        }
        updated = incident
      }, {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      })
    } finally {
      await session.endSession()
    }
    return incidentDto(updated)
  }

  async function assign(id, input, actor) {
    assertObjectId(id)
    validateObject(input)
    const unknown = Object.keys(input).filter((key) => key !== 'assignedTo')
    if (unknown.length) throw httpError(400, 'VALIDATION_ERROR', `Field '${unknown[0]}' cannot be set during assignment.`)
    const assignedTo = input.assignedTo
    if (assignedTo !== null && (typeof assignedTo !== 'string' || !mongoose.isValidObjectId(assignedTo))) {
      throw httpError(400, 'VALIDATION_ERROR', 'assignedTo must be an Engineer user ID or null.')
    }

    await ensureModels()
    const session = await startSession()
    let updated
    try {
      await session.withTransaction(async () => {
        const incident = await IncidentModel.findById(id).session(session)
        if (!incident) throw httpError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.')
        if (incident.status === 'Closed') throw httpError(409, 'INCIDENT_CLOSED', 'Closed incidents cannot be reassigned.')

        let assignee = null
        if (assignedTo !== null) {
          assignee = await UserModel.findById(assignedTo).select('_id role isActive').session(session)
          if (!assignee || assignee.isActive === false || assignee.role !== 'Engineer') {
            throw httpError(400, 'INVALID_ASSIGNEE', 'Assignee must be an active Engineer.')
          }
        }

        const beforeId = toId(incident.assignedTo)
        const afterId = toId(assignee)
        if (beforeId === afterId) {
          updated = incident
          return
        }
        incident.assignedTo = assignee?._id || null
        await incident.save({ session })
        await appendAudit(
          session,
          incident,
          actor.id,
          'incident.assigned',
          { assignedTo: beforeId },
          { assignedTo: afterId },
        )
        updated = incident
      }, {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      })
    } finally {
      await session.endSession()
    }
    return incidentDto(updated)
  }

  return { create, list, getSummary, getById, update, assign }
}

module.exports = { createIncidentsService, transitions }
