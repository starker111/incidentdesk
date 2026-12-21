const jwt = require('jsonwebtoken')
const { httpError } = require('../../utils/httpError')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_MAX_BYTES = 72

function safeUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

function validateRegistration(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'VALIDATION_ERROR', 'A JSON object is required.')
  }
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const password = typeof input.password === 'string' ? input.password : ''

  if (name.length < 2 || name.length > 80) {
    throw httpError(400, 'VALIDATION_ERROR', 'Name must be between 2 and 80 characters.')
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw httpError(400, 'VALIDATION_ERROR', 'Enter a valid email address.')
  }
  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw httpError(400, 'VALIDATION_ERROR', 'Password must be at least 12 characters and no more than 72 UTF-8 bytes.')
  }
  return { name, email, password }
}

function createAuthService({ User, jwtSecret, jwtExpiresIn, tokenLibrary = jwt }) {
  function signToken(user) {
    if (!jwtSecret || !jwtExpiresIn) {
      throw new Error('JWT configuration is unavailable.')
    }
    return tokenLibrary.sign({ sub: String(user._id || user.id) }, jwtSecret, { expiresIn: jwtExpiresIn })
  }

  async function register(input) {
    const values = validateRegistration(input)
    const duplicate = await User.findOne({ email: values.email })
    if (duplicate) {
      throw httpError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.')
    }

    const user = new User({ ...values, role: 'Viewer' })
    try {
      await user.save()
    } catch (error) {
      if (error?.code === 11000) {
        throw httpError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.')
      }
      throw error
    }
    return safeUser(user)
  }

  async function login(input) {
    const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
    const password = typeof input?.password === 'string' ? input.password : ''
    if (!email || !password || email.length > 254) {
      throw httpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }

    const user = await User.findOne({ email }).select('+password')
    const passwordMatches = user && Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_BYTES && await user.verifyPassword(password)
    if (!user || user.isActive === false || !passwordMatches) {
      throw httpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }
    return { user: safeUser(user), token: signToken(user) }
  }

  async function getById(id) {
    const user = await User.findById(id)
    return user ? safeUser(user) : null
  }

  return { register, login, getById }
}

module.exports = { createAuthService, safeUser, validateRegistration }
