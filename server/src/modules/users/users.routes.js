const express = require('express')
const { createAuthenticate, authorizeRoles } = require('../../middleware/authenticate')
const { createUsersController } = require('./users.controller')

function createUsersRouter({ authService, userService, jwtSecret }) {
  const router = express.Router()
  const authenticate = createAuthenticate({ authService, jwtSecret: jwtSecret || process.env.JWT_SECRET })
  const requireAdmin = authorizeRoles('Admin')
  const controller = createUsersController({ userService })

  router.get('/', authenticate, requireAdmin, controller.list)
  router.patch('/:userId/role', authenticate, requireAdmin, controller.updateRole)

  return router
}

module.exports = { createUsersRouter }
