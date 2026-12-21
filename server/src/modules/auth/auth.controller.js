const COOKIE_NAME = 'incidentdesk_token'

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api',
  }
}

function createAuthController({ authService }) {
  return {
    register: async (request, response) => {
      const user = await authService.register(request.body)
      response.status(201).json({ user })
    },
    login: async (request, response) => {
      const { user, token } = await authService.login(request.body)
      const decoded = require('jsonwebtoken').decode(token)
      response.cookie(COOKIE_NAME, token, {
        ...cookieOptions(),
        maxAge: Math.max(0, decoded.exp * 1000 - Date.now()),
      })
      response.status(200).json({ user })
    },
    me: (request, response) => response.status(200).json({ user: request.user }),
    logout: (_request, response) => response.clearCookie(COOKIE_NAME, cookieOptions()).status(204).end(),
  }
}

module.exports = { createAuthController, COOKIE_NAME, cookieOptions }
