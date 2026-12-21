const mongoose = require('mongoose')

const adminRoleGuardSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  revision: { type: Number, default: 0, required: true },
}, { versionKey: false })

module.exports = mongoose.models.AdminRoleGuard || mongoose.model('AdminRoleGuard', adminRoleGuardSchema)
