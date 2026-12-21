const express = require('express')
const { createAuthenticate } = require('../../middleware/authenticate')
const { createAuthController } = require('./auth.controller')

function createAuthRouter({ authService, jwtSecret }) {
  const router = express.Router()
  const controller = createAuthController({ authService })
  const authenticate = createAuthenticate({ authService, jwtSecret: jwtSecret || process.env.JWT_SECRET })

  router.post('/register', controller.register)
  router.post('/login', controller.login)
  router.get('/me', authenticate, controller.me)
  router.post('/logout', controller.logout)

  return router
}

module.exports = { createAuthRouter }
