const assert = require('node:assert/strict')
const test = require('node:test')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const request = require('supertest')
const { createApp } = require('../src/app')
const { createAuthService } = require('../src/modules/auth/auth.service')
const { createUserService } = require('../src/modules/users/users.service')
const { comparePassword, hashPassword } = require('../src/modules/auth/password')

const secret = 'incidentdesk-test-secret-with-more-than-32-bytes'

function createHarness() {
  const records = new Map()

  class MemoryUser {
    constructor(values) {
      Object.assign(this, values)
      this._id = new mongoose.Types.ObjectId().toString()
      this.createdAt = new Date()
      this.updatedAt = this.createdAt
    }

    async save() {
      const duplicate = [...records.values()].some((user) => user.email === this.email && user._id !== this._id)
      if (duplicate) {
        const error = new Error('duplicate key')
        error.code = 11000
        throw error
      }
      if (!this.password.startsWith('$2')) this.password = await hashPassword(this.password)
      this.updatedAt = new Date()
      records.set(this._id, this)
      return this
    }

    verifyPassword(candidate) {
      return comparePassword(candidate, this.password)
    }

    static findOne({ email }) {
      const query = Promise.resolve([...records.values()].find((user) => user.email === email) || null)
      query.select = () => query
      return query
    }

    static findById(id) {
      const query = Promise.resolve(records.get(String(id)) || null)
      query.session = () => query
      return query
    }

    static find() {
      return { sort: async () => [...records.values()].sort((a, b) => b.createdAt - a.createdAt) }
    }

    static countDocuments({ role }) {
      const query = Promise.resolve([...records.values()].filter((user) => user.role === role).length)
      query.session = () => query
      return query
    }
  }

  const userService = createUserService({
    UserModel: MemoryUser,
    GuardModel: { init: async () => {}, updateOne: async () => ({}) },
    startSession: async () => ({
      withTransaction: async (callback) => callback(),
      endSession: async () => {},
    }),
  })
  const authService = createAuthService({ User: MemoryUser, jwtSecret: secret, jwtExpiresIn: '1h' })
  const app = createApp({
    config: { frontendOrigin: 'http://localhost:5173', jwtSecret: secret, jwtExpiresIn: '1h' },
    authService,
    userService,
  })

  async function createAdmin(values = {}) {
    const user = new MemoryUser({
      name: 'Incident Admin', email: 'admin@example.com', password: 'Correct-Horse-Battery-7!', role: 'Admin', ...values,
    })
    await user.save()
    return user
  }

  return { app, authService, createAdmin, records }
}

test('registration creates a normalized Viewer and never returns the password hash', async () => {
  const { app, records } = createHarness()
  const response = await request(app).post('/api/auth/register').send({
    name: '  Sam Responder  ', email: ' SAM@Example.com ', password: 'Correct-Horse-Battery-7!', role: 'Admin',
  })

  assert.equal(response.status, 201)
  assert.equal(response.body.user.name, 'Sam Responder')
  assert.equal(response.body.user.email, 'sam@example.com')
  assert.equal(response.body.user.role, 'Viewer')
  assert.equal('password' in response.body.user, false)
  assert.match([...records.values()][0].password, /^\$2/)
})

test('duplicate registration returns a conflict, including case-insensitive email matches', async () => {
  const { app } = createHarness()
  const values = { name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!' }
  assert.equal((await request(app).post('/api/auth/register').send(values)).status, 201)
  const duplicate = await request(app).post('/api/auth/register').send({ ...values, email: 'SAM@EXAMPLE.COM' })

  assert.equal(duplicate.status, 409)
  assert.equal(duplicate.body.error.code, 'EMAIL_ALREADY_REGISTERED')
})

test('password hashing stores a bcrypt hash that verifies against the original password', async () => {
  const password = 'Correct-Horse-Battery-7!'
  const hash = await hashPassword(password)

  assert.notEqual(hash, password)
  assert.match(hash, /^\$2/)
  assert.equal(await comparePassword(password, hash), true)
  assert.equal(await comparePassword('wrong password', hash), false)
})

test('login issues a signed expiring JWT in an HttpOnly cookie and returns safe user data', async () => {
  const { app } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const response = await request(app).post('/api/auth/login').send({
    email: 'SAM@example.com', password: 'Correct-Horse-Battery-7!',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.user.email, 'sam@example.com')
  assert.equal('password' in response.body.user, false)
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i)
  assert.match(response.headers['set-cookie'][0], /SameSite=Strict/i)
  const token = response.headers['set-cookie'][0].match(/incidentdesk_token=([^;]+)/)[1]
  const payload = jwt.verify(decodeURIComponent(token), secret)
  assert.equal(payload.sub, response.body.user.id)
  assert.ok(payload.exp > payload.iat)
})

test('production login cookie is Secure as well as HttpOnly and SameSite strict', async () => {
  const { app } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const originalNodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    const response = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'Correct-Horse-Battery-7!' })
    assert.equal(response.status, 200)
    assert.match(response.headers['set-cookie'][0], /HttpOnly/i)
    assert.match(response.headers['set-cookie'][0], /Secure/i)
    assert.match(response.headers['set-cookie'][0], /SameSite=Strict/i)
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = originalNodeEnv
  }
})

test('invalid login credentials use the same generic response', async () => {
  const { app } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const missingEmail = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Correct-Horse-Battery-7!' })
  const wrongPassword = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'Incorrect-Password-123!' })

  assert.equal(missingEmail.status, 401)
  assert.equal(wrongPassword.status, 401)
  assert.deepEqual(missingEmail.body, wrongPassword.body)
})

test('inactive users cannot log in and receive the same generic credentials error', async () => {
  const { app, records } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const user = [...records.values()][0]
  user.isActive = false

  const inactive = await request(app).post('/api/auth/login').send({
    email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const unknown = await request(app).post('/api/auth/login').send({
    email: 'nobody@example.com', password: 'Correct-Horse-Battery-7!',
  })

  assert.equal(inactive.status, 401)
  assert.deepEqual(inactive.body, unknown.body)
  assert.equal(inactive.body.error.code, 'INVALID_CREDENTIALS')
})

test('JWT authentication accepts a valid cookie and returns the current safe user', async () => {
  const { app } = createHarness()
  const registered = await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const login = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const response = await request(app).get('/api/auth/me').set('Cookie', cookie)

  assert.equal(response.status, 200)
  assert.equal(response.body.user.id, registered.body.user.id)
  assert.equal(response.body.user.isActive, true)
  assert.equal('password' in response.body.user, false)
})

test('an existing JWT is rejected after its account becomes inactive', async () => {
  const { app, records } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const login = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const user = [...records.values()][0]
  user.isActive = false

  const response = await request(app).get('/api/auth/me').set('Cookie', cookie)

  assert.equal(response.status, 401)
  assert.deepEqual(response.body, {
    error: { code: 'UNAUTHORIZED', message: 'Authentication is required.' },
  })
})

test('missing and invalid JWTs are rejected consistently', async () => {
  const { app } = createHarness()
  const missing = await request(app).get('/api/auth/me')
  const invalid = await request(app).get('/api/auth/me').set('Cookie', 'incidentdesk_token=not-a-jwt')

  assert.equal(missing.status, 401)
  assert.equal(invalid.status, 401)
  assert.deepEqual(missing.body, invalid.body)
  assert.equal(missing.body.error.code, 'UNAUTHORIZED')
})

test('logout clears the session cookie', async () => {
  const { app } = createHarness()
  const response = await request(app).post('/api/auth/logout')

  assert.equal(response.status, 204)
  assert.match(response.headers['set-cookie'][0], /incidentdesk_token=;/)
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i)
})

test('Viewer access to Admin user management is forbidden', async () => {
  const { app } = createHarness()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const login = await request(app).post('/api/auth/login').send({ email: 'sam@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const response = await request(app).get('/api/users').set('Cookie', cookie)

  assert.equal(response.status, 403)
  assert.equal(response.body.error.code, 'FORBIDDEN')
})

test('Admin can list users and update a role', async () => {
  const { app, createAdmin } = createHarness()
  await createAdmin()
  await request(app).post('/api/auth/register').send({
    name: 'Sam Responder', email: 'sam@example.com', password: 'Correct-Horse-Battery-7!',
  })
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const list = await request(app).get('/api/users').set('Cookie', cookie)
  const target = list.body.users.find((user) => user.email === 'sam@example.com')
  const update = await request(app).patch(`/api/users/${target.id}/role`).set('Cookie', cookie).send({ role: 'Engineer' })

  assert.equal(list.status, 200)
  assert.equal(list.body.users.length, 2)
  assert.equal('password' in list.body.users[0], false)
  assert.equal(update.status, 200)
  assert.equal(update.body.user.role, 'Engineer')
})

test('Admin cannot demote the last Admin', async () => {
  const { app, createAdmin } = createHarness()
  await createAdmin()
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const adminId = login.body.user.id
  const response = await request(app).patch(`/api/users/${adminId}/role`).set('Cookie', cookie).send({ role: 'Viewer' })

  assert.equal(response.status, 409)
  assert.equal(response.body.error.code, 'LAST_ADMIN_REQUIRED')
})

test('Admin role updates reject invalid role names', async () => {
  const { app, createAdmin } = createHarness()
  await createAdmin()
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Correct-Horse-Battery-7!' })
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  const response = await request(app).patch(`/api/users/${login.body.user.id}/role`).set('Cookie', cookie).send({ role: 'Root' })

  assert.equal(response.status, 400)
  assert.equal(response.body.error.code, 'VALIDATION_ERROR')
})
