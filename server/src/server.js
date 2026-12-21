const { readConfig } = require('./config/env')
const { createApp } = require('./app')
const { connectDatabase } = require('./config/database')
const mongoose = require('mongoose')

async function startServer() {
  const config = readConfig()
  const app = createApp({ config })
  try {
    await connectDatabase(config.mongodbUri)
  } catch {
    throw new Error('MongoDB connection failed; check configuration and network reachability.')
  }

  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(config.port, () => resolve(listener))
    listener.once('error', reject)
  })
  console.info(`IncidentDesk API listening on port ${config.port}`)
  return server
}

async function shutdownServer(server) {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
  }
  await mongoose.disconnect()
}

if (require.main === module) {
  startServer()
    .then((server) => {
      let shuttingDown = false
      const shutdown = async () => {
        if (shuttingDown) return
        shuttingDown = true
        try {
          await shutdownServer(server)
        } catch {
          console.error('Graceful shutdown failed.')
          process.exitCode = 1
        }
      }
      process.once('SIGINT', shutdown)
      process.once('SIGTERM', shutdown)
    })
    .catch((error) => {
      console.error(`IncidentDesk startup failed: ${error.message}`)
      process.exitCode = 1
    })
}

module.exports = { startServer, shutdownServer }
