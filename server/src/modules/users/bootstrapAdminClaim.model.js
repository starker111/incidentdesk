const mongoose = require('mongoose')

const bootstrapAdminClaimSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  email: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, required: true },
}, { versionKey: false })

module.exports = mongoose.models.BootstrapAdminClaim || mongoose.model('BootstrapAdminClaim', bootstrapAdminClaimSchema)
