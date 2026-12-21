const jwt = require('jsonwebtoken')
const { httpError } = require('../utils/httpError')

function readToken(request) {
  const cookieHeader = request.headers.cookie || ''
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('incidentdesk_token='))
  if (cookie) {
    try {
      return decodeURIComponent(cookie.slice('incidentdesk_token='.length))
    } catch {
      return null
    }
  }

  const authorization = request.headers.authorization || ''
  return authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : null
}

function createAuthenticate({ authService, jwtSecret, tokenLibrary = jwt }) {
  return async function authenticate(request, _response, next) {
    const token = readToken(request)
    if (!token) {
      return next(httpError(401, 'UNAUTHORIZED', 'Authentication is required.'))
    }

    try {
      const payload = tokenLibrary.verify(token, jwtSecret)
      const user = await authService.getById(payload.sub)
      if (!user || user.isActive === false) {
        return next(httpError(401, 'UNAUTHORIZED', 'Authentication is required.'))
      }
      request.user = user
      return next()
    } catch {
      return next(httpError(401, 'UNAUTHORIZED', 'Authentication is required.'))
    }
  }
}

function authorizeRoles(...allowedRoles) {
  return function authorize(request, _response, next) {
    if (!request.user) {
      return next(httpError(401, 'UNAUTHORIZED', 'Authentication is required.'))
    }
    if (!allowedRoles.includes(request.user.role)) {
      return next(httpError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'))
    }
    return next()
  }
}

module.exports = { createAuthenticate, authorizeRoles, readToken }
