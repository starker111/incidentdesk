const express = require('express')
const { createAuthenticate, authorizeRoles } = require('../../middleware/authenticate')
const { createIncidentsController } = require('./incidents.controller')

function createIncidentsRouter({ authService, incidentsService, jwtSecret }) {
  const router = express.Router()
  const authenticate = createAuthenticate({ authService, jwtSecret: jwtSecret || process.env.JWT_SECRET })
  const canCreate = authorizeRoles('Admin', 'Engineer')
  const adminOnly = authorizeRoles('Admin')
  const controller = createIncidentsController({ incidentsService })

  router.use(authenticate)
  router.post('/', canCreate, controller.create)
  router.get('/summary', controller.summary)
  router.get('/', controller.list)
  router.get('/:id', controller.getById)
  router.patch('/:id/assign', adminOnly, controller.assign)
  router.patch('/:id', controller.update)

  return router
}

module.exports = { createIncidentsRouter }
