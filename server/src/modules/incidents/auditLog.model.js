const mongoose = require('mongoose')
const { httpError } = require('../../utils/httpError')

const actions = [
  'incident.created',
  'incident.updated',
  'incident.severity_changed',
  'incident.status_changed',
  'incident.assigned',
  'incident.comment_added',
]

const auditLogSchema = new mongoose.Schema({
  incident: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Incident',
    required: true,
    immutable: true,
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    immutable: true,
  },
  action: {
    type: String,
    enum: actions,
    required: true,
    immutable: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
    immutable: true,
  },
  before: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
    immutable: true,
  },
  after: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    immutable: true,
  },
}, { versionKey: false })

auditLogSchema.index({ incident: 1, timestamp: 1 })

auditLogSchema.pre('save', function blockAuditEdits() {
  if (!this.isNew) throw httpError(405, 'AUDIT_LOG_IMMUTABLE', 'Audit records are append-only.')
})

auditLogSchema.pre('deleteOne', { document: true, query: false }, function blockAuditDocumentDelete() {
  throw httpError(405, 'AUDIT_LOG_IMMUTABLE', 'Audit records are append-only.')
})

auditLogSchema.pre([
  'updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany',
  'findOneAndDelete', 'findOneAndReplace',
], function blockAuditQueryMutation() {
  throw httpError(405, 'AUDIT_LOG_IMMUTABLE', 'Audit records are append-only.')
})

auditLogSchema.pre('bulkWrite', function blockAuditBulkMutation() {
  throw httpError(405, 'AUDIT_LOG_IMMUTABLE', 'Audit records are append-only.')
})

const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)
module.exports = AuditLog
module.exports.actions = actions
