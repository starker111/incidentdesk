const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const originalNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = 'test'
const { readConfig } = require('../src/config/env')
if (originalNodeEnv === undefined) delete process.env.NODE_ENV
else process.env.NODE_ENV = originalNodeEnv

const validBaseConfig = {
  PORT: '5000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/incidentdesk?replicaSet=rs0',
  FRONTEND_ORIGIN: 'http://localhost:5173',
  JWT_SECRET: randomBytes(32).toString('base64url'),
  JWT_EXPIRES_IN: '1h',
}

test('configuration rejects long known JWT placeholders without echoing them', () => {
  const exampleEnvironment = fs.readFileSync(path.resolve(__dirname, '../.env.example'), 'utf8')
  const exampleSecret = exampleEnvironment.match(/^JWT_SECRET=(.*)$/m)?.[1]
  assert.ok(exampleSecret, 'the example environment must include an explicit invalid secret placeholder')
  const placeholders = [
    exampleSecret,
    'REPLACE_THIS_WITH_OUTPUT_FROM_CRYPTO_RANDOMBYTES',
    'replace-this-with-at-least-32-random-bytes',
    'change-me-please-use-a-random-secret-value',
    'your-jwt-secret-should-be-generated-randomly',
    'example-secret-value-that-is-long-enough-123',
    'default-secret-value-that-is-long-enough-123',
    'this-is-a-secret-value-that-is-long-enough-123',
    'temporary-development-key-with-more-than-32-bytes',
    'a'.repeat(40),
    '12345678'.repeat(5),
  ]

  for (const placeholder of new Set(placeholders)) {
    let thrown
    try {
      readConfig({ ...validBaseConfig, JWT_SECRET: placeholder })
    } catch (error) {
      thrown = error
    }

    assert.ok(thrown instanceof Error, 'placeholder should be rejected')
    assert.match(thrown.message, /JWT_SECRET must be a unique, non-placeholder value of at least 32 bytes/)
    assert.equal(thrown.message.includes(placeholder), false)
  }
})

test('configuration accepts a randomly generated JWT secret of at least 32 bytes', () => {
  const jwtSecret = randomBytes(32).toString('base64url')
  const config = readConfig({ ...validBaseConfig, JWT_SECRET: jwtSecret })

  assert.equal(config.jwtSecret, jwtSecret)
  assert.equal(config.jwtExpiresIn, '1h')
})

test('configuration retains the 32-byte minimum', () => {
  assert.throws(
    () => readConfig({ ...validBaseConfig, JWT_SECRET: 'x'.repeat(31) }),
    /JWT_SECRET must be a unique, non-placeholder value of at least 32 bytes/,
  )
})
