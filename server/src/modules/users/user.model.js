const mongoose = require('mongoose')
const { hashPassword, comparePassword } = require('../auth/password')

const roles = ['Admin', 'Engineer', 'Viewer']

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    unique: true,
    index: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 12,
    maxlength: 72,
    select: false,
  },
  role: {
    type: String,
    enum: roles,
    default: 'Viewer',
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true,
  },
}, { timestamps: true })

userSchema.pre('save', async function hashChangedPassword() {
  if (this.isModified('password')) {
    this.password = await hashPassword(this.password)
  }
})

userSchema.methods.verifyPassword = function verifyUserPassword(candidate) {
  return comparePassword(candidate, this.password)
}

const User = mongoose.models.User || mongoose.model('User', userSchema)

module.exports = User
module.exports.roles = roles
