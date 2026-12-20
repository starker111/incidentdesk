const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const healthRoutes = require('./modules/health/health.routes')
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler')

const app = express()
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: frontendOrigin }))
app.use(express.json({ limit: '100kb' }))
app.use('/api/health', healthRoutes)
app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app
