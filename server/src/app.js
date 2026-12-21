const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const { createAuthRouter } = require('./modules/auth/auth.routes')
const { createUsersRouter } = require('./modules/users/users.routes')
const { createAuthService } = require('./modules/auth/auth.service')
const { createUserService } = require('./modules/users/users.service')
const { createIncidentsRouter } = require('./modules/incidents/incidents.routes')
const { createIncidentsService } = require('./modules/incidents/incidents.service')
const { createCommentsRouter } = require('./modules/comments/comments.routes')
const { createCommentsService } = require('./modules/comments/comments.service')
const User = require('./modules/users/user.model')
const healthRoutes = require('./modules/health/health.routes')
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler')

function createApp({ config = {}, authService, userService, incidentsService, commentsService } = {}) {
  const frontendOrigin = config.frontendOrigin || process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
  const resolvedAuthService = authService || createAuthService({
    User,
    jwtSecret: config.jwtSecret || process.env.JWT_SECRET,
    jwtExpiresIn: config.jwtExpiresIn || process.env.JWT_EXPIRES_IN,
  })
  const resolvedUserService = userService || createUserService({ UserModel: User })
  const resolvedIncidentsService = incidentsService || createIncidentsService()
  const resolvedCommentsService = commentsService || createCommentsService()
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: frontendOrigin, credentials: true }))
  app.use(express.json({ limit: '100kb' }))
  app.use('/api/health', healthRoutes)
  app.use('/api/auth', createAuthRouter({ authService: resolvedAuthService, jwtSecret: config.jwtSecret }))
  app.use('/api/users', createUsersRouter({
    authService: resolvedAuthService,
    userService: resolvedUserService,
    jwtSecret: config.jwtSecret,
  }))
  app.use('/api/incidents/:incidentId/comments', createCommentsRouter({
    authService: resolvedAuthService,
    commentsService: resolvedCommentsService,
    jwtSecret: config.jwtSecret,
  }))
  app.use('/api/incidents', createIncidentsRouter({
    authService: resolvedAuthService,
    incidentsService: resolvedIncidentsService,
    jwtSecret: config.jwtSecret,
  }))
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

const app = createApp()
app.createApp = createApp

module.exports = app
