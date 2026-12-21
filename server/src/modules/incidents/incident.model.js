const mongoose = require('mongoose')

const severities = ['P1', 'P2', 'P3', 'P4']
const statuses = ['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']

const incidentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 160,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 10000,
  },
  severity: {
    type: String,
    enum: severities,
    required: true,
  },
  status: {
    type: String,
    enum: statuses,
    default: 'Open',
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    immutable: true,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true })

incidentSchema.index({ status: 1, updatedAt: -1 })
incidentSchema.index({ severity: 1, updatedAt: -1 })
incidentSchema.index({ createdBy: 1, updatedAt: -1 })
incidentSchema.index({ assignedTo: 1, updatedAt: -1 })

module.exports = mongoose.models.Incident || mongoose.model('Incident', incidentSchema)
module.exports.severities = severities
module.exports.statuses = statuses
