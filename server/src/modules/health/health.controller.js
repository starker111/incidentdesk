const mongoose = require('mongoose')

function getHealth(_request, response) {
  response.status(200).json({ status: 'ok', service: 'incidentdesk-api' })
}

function getReadiness(_request, response) {
  const databaseReady = mongoose.connection.readyState === 1

  response.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ready' : 'not_ready',
    service: 'incidentdesk-api',
    database: databaseReady ? 'connected' : 'disconnected',
  })
}

module.exports = { getHealth, getReadiness }
