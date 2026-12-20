const path = require('node:path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

function readConfig(env = process.env) {
  const rawPort = env.PORT === undefined || env.PORT === '' ? '5000' : env.PORT
  if (!/^\d+$/.test(rawPort)) {
    throw new Error('PORT must be an integer between 1 and 65535.')
  }

  const port = Number(rawPort)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.')
  }

  const mongodbUri = env.MONGODB_URI?.trim()
  if (!mongodbUri || !/^mongodb(?:\+srv)?:\/\//i.test(mongodbUri)) {
    throw new Error('MONGODB_URI must be a MongoDB connection URI.')
  }

  const frontendOrigin = (env.FRONTEND_ORIGIN || 'http://localhost:5173').trim()

  let originUrl
  try {
    originUrl = new URL(frontendOrigin)
  } catch {
    throw new Error('FRONTEND_ORIGIN must be a valid HTTP or HTTPS origin.')
  }
  if (!['http:', 'https:'].includes(originUrl.protocol) ||
      originUrl.origin !== frontendOrigin.replace(/\/$/, '')) {
    throw new Error('FRONTEND_ORIGIN must be a valid HTTP or HTTPS origin.')
  }

  return { port, mongodbUri, frontendOrigin: originUrl.origin }
}

module.exports = { readConfig }
