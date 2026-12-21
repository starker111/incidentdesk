const path = require('node:path')
const dotenv = require('dotenv')

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') })
}

function isPlaceholderSecret(secret) {
  const normalized = secret.toLowerCase().replace(/[^a-z0-9]/g, '')
  const placeholderTokens = [
    'replace', 'placeholder', 'changeme', 'changeit', 'pleasechange', 'your',
    'example', 'sample', 'default', 'password', 'secret', 'insecure', 'temporary',
  ]

  const repeatedPattern = /^(?:([a-z0-9])\1{31,}|(.{1,8})\2{3,})$/
  return placeholderTokens.some((token) => normalized.includes(token)) || repeatedPattern.test(normalized)
}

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

  const jwtSecret = env.JWT_SECRET?.trim()
  if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32 || isPlaceholderSecret(jwtSecret)) {
    throw new Error('JWT_SECRET must be a unique, non-placeholder value of at least 32 bytes.')
  }

  const jwtExpiresIn = (env.JWT_EXPIRES_IN || '').trim()
  if (!/^\d+(?:s|m|h|d)$/.test(jwtExpiresIn) || Number.parseInt(jwtExpiresIn, 10) < 1) {
    throw new Error('JWT_EXPIRES_IN must be a positive duration such as 15m, 1h, or 1d.')
  }

  return { port, mongodbUri, frontendOrigin: originUrl.origin, jwtSecret, jwtExpiresIn }
}

module.exports = { readConfig }
