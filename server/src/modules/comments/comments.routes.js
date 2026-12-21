const express = require('express')
const { createAuthenticate, authorizeRoles } = require('../../middleware/authenticate')
const { createCommentsController } = require('./comments.controller')

function createCommentsRouter({ authService, commentsService, jwtSecret }) {
  const router = express.Router({ mergeParams: true })
  const authenticate = createAuthenticate({ authService, jwtSecret: jwtSecret || process.env.JWT_SECRET })
  const canComment = authorizeRoles('Admin', 'Engineer')
  const controller = createCommentsController({ commentsService })

  router.use(authenticate)
  router.get('/', controller.list)
  router.post('/', canComment, controller.create)

  return router
}

module.exports = { createCommentsRouter }
