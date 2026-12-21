const mongoose = require('mongoose')

const commentSchema = new mongoose.Schema({
  incident: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Incident',
    required: true,
    immutable: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    immutable: true,
  },
  body: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 5000,
  },
}, { timestamps: { createdAt: true, updatedAt: false } })

commentSchema.index({ incident: 1, createdAt: 1 })

module.exports = mongoose.models.Comment || mongoose.model('Comment', commentSchema)
