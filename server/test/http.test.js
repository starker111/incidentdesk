const assert = require('node:assert/strict')
const test = require('node:test')
const express = require('express')
const mongoose = require('mongoose')
const request = require('supertest')
const { errorHandler } = require('../src/middleware/errorHandler')

const originalReadyState = mongoose.connection.readyState
const originalNodeEnv = process.env.NODE_ENV
const originalFrontendOrigin = process.env.FRONTEND_ORIGIN
process.env.FRONTEND_ORIGIN = 'http://localhost:5173'
const app = require('../src/app')

test.after(() => {
  mongoose.connection.readyState = originalReadyState
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV
  } else {
    process.env.NODE_ENV = originalNodeEnv
  }
  if (originalFrontendOrigin === undefined) {
    delete process.env.FRONTEND_ORIGIN
  } else {
    process.env.FRONTEND_ORIGIN = originalFrontendOrigin
  }
})

test('liveness reports that the API process is responding', async () => {
  const response = await request(app).get('/api/health')

  assert.equal(response.status, 200)
  assert.deepEqual(response.body, {
    status: 'ok',
    service: 'incidentdesk-api',
  })
})

test('readiness returns 503 while MongoDB is disconnected', async () => {
  mongoose.connection.readyState = 0
  const response = await request(app).get('/api/health/ready')

  assert.equal(response.status, 503)
  assert.equal(response.body.status, 'not_ready')
  assert.equal(response.body.database, 'disconnected')
})

test('readiness returns 200 while MongoDB is connected', async () => {
  mongoose.connection.readyState = 1
  const response = await request(app).get('/api/health/ready')

  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'ready')
  assert.equal(response.body.database, 'connected')
})

test('unknown routes return a consistent JSON 404', async () => {
  const response = await request(app).get('/missing')

  assert.equal(response.status, 404)
  assert.deepEqual(response.body, {
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found.',
    },
  })
})

test('production errors do not expose internal messages or stack traces', async () => {
  const errorApp = express()
  errorApp.get('/failure', (_request, _response, next) => {
    next(new Error('private database details'))
  })
  errorApp.use(errorHandler)
  process.env.NODE_ENV = 'production'

  const response = await request(errorApp).get('/failure')

  assert.equal(response.status, 500)
  assert.deepEqual(response.body, {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error.',
    },
  })
  assert.equal(JSON.stringify(response.body).includes('private database details'), false)
})

test('security headers are set and Express identification is disabled', async () => {
  const response = await request(app).get('/api/health')

  assert.equal(response.headers['x-powered-by'], undefined)
  assert.equal(response.headers['x-content-type-options'], 'nosniff')
})

test('CORS allows the configured frontend origin', async () => {
  const response = await request(app)
    .get('/api/health')
    .set('Origin', 'http://localhost:5173')

  assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173')
})

test('JSON body parser rejects payloads over the configured limit', async () => {
  const response = await request(app)
    .post('/api/health')
    .set('Content-Type', 'application/json')
    .send(Buffer.alloc(100 * 1024 + 1, 'a'))

  assert.equal(response.status, 413)
  assert.equal(typeof response.body.error.message, 'string')
})
