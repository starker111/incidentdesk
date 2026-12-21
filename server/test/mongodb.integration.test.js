const assert = require('node:assert/strict')
const test = require('node:test')
const mongoose = require('mongoose')
const request = require('supertest')
const { MongoMemoryReplSet } = require('mongodb-memory-server')
const User = require('../src/modules/users/user.model')
const AdminRoleGuard = require('../src/modules/users/adminRoleGuard.model')
const BootstrapAdminClaim = require('../src/modules/users/bootstrapAdminClaim.model')
const Incident = require('../src/modules/incidents/incident.model')
const AuditLog = require('../src/modules/incidents/auditLog.model')
const Comment = require('../src/modules/comments/comment.model')
const { createUserService } = require('../src/modules/users/users.service')
const { createIncidentsService } = require('../src/modules/incidents/incidents.service')
const { createCommentsService } = require('../src/modules/comments/comments.service')
const originalNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = 'test'
const { createInitialAdmin, BOOTSTRAP_CLAIM_ID } = require('../scripts/bootstrap-admin')
if (originalNodeEnv === undefined) delete process.env.NODE_ENV
else process.env.NODE_ENV = originalNodeEnv
const { createApp } = require('../src/app')

let replicaSet
const testJwtSecret = 'incidentdesk-integration-secret-at-least-32-bytes'
const app = createApp({
  config: {
    frontendOrigin: 'http://localhost:5173',
    jwtSecret: testJwtSecret,
    jwtExpiresIn: '1h',
  },
})

test.before(async () => {
  replicaSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  })
  await mongoose.connect(replicaSet.getUri())
  await Promise.all([
    User.init(), AdminRoleGuard.init(), BootstrapAdminClaim.init(), Incident.init(), AuditLog.init(), Comment.init(),
  ])
})

test.beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    AdminRoleGuard.deleteMany({}),
    BootstrapAdminClaim.deleteMany({}),
    Incident.deleteMany({}),
    Comment.deleteMany({}),
    AuditLog.collection.deleteMany({}),
  ])
})

test.after(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  if (replicaSet) await replicaSet.stop()
})

async function createUser({ name, email, role = 'Viewer' }) {
  const user = new User({ name, email, password: 'Correct-Horse-Battery-7!', role })
  await user.save()
  return user
}

async function createIncidentThroughApi(cookie, values = {}) {
  return request(app).post('/api/incidents').set('Cookie', cookie).send({
    title: 'Payment API unavailable',
    description: 'Requests to the primary payment endpoint are failing.',
    severity: 'P2',
    ...values,
  })
}

async function loginCookie(email) {
  const response = await request(app).post('/api/auth/login').send({
    email,
    password: 'Correct-Horse-Battery-7!',
  })
  assert.equal(response.status, 200)
  return response.headers['set-cookie'][0].split(';')[0]
}

test('MongoDB integration: Admin can change a user role', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const viewer = await createUser({ name: 'Viewer One', email: 'viewer-one@example.com' })
  const service = createUserService()

  const updated = await service.updateRole(String(viewer._id), 'Engineer')

  assert.equal(updated.role, 'Engineer')
  assert.equal((await User.findById(viewer._id)).role, 'Engineer')
  assert.equal((await User.findById(admin._id)).role, 'Admin')
})

test('MongoDB integration: a single remaining Admin cannot be demoted', async () => {
  const admin = await createUser({ name: 'Only Admin', email: 'only-admin@example.com', role: 'Admin' })
  const service = createUserService()

  await assert.rejects(
    service.updateRole(String(admin._id), 'Viewer'),
    (error) => error.status === 409 && error.code === 'LAST_ADMIN_REQUIRED',
  )
  assert.equal((await User.findById(admin._id)).role, 'Admin')
})

test('MongoDB integration: concurrent Admin demotions preserve one Admin', async () => {
  const first = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const second = await createUser({ name: 'Admin Two', email: 'admin-two@example.com', role: 'Admin' })
  const service = createUserService()

  const outcomes = await Promise.allSettled([
    service.updateRole(String(first._id), 'Viewer'),
    service.updateRole(String(second._id), 'Engineer'),
  ])
  const succeeded = outcomes.filter((outcome) => outcome.status === 'fulfilled')
  const rejected = outcomes.filter((outcome) => outcome.status === 'rejected')

  assert.equal(succeeded.length, 1, JSON.stringify(outcomes))
  assert.equal(rejected.length, 1, JSON.stringify(outcomes))
  assert.equal(rejected[0].reason.status, 409)
  assert.equal(rejected[0].reason.code, 'LAST_ADMIN_REQUIRED')
  assert.equal(await User.countDocuments({ role: 'Admin' }), 1)
})

test('MongoDB integration: failure after a transactional write rolls the role back', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  await createUser({ name: 'Admin Two', email: 'admin-two@example.com', role: 'Admin' })
  const failingModel = {
    findById(id) {
      return {
        session(session) {
          const query = User.findById(id).session(session)
          return {
            then(resolve, reject) {
              return query.then((user) => {
                if (user) {
                  const save = user.save.bind(user)
                  user.save = async (options) => {
                    await save(options)
                    throw new Error('Injected failure after the MongoDB write.')
                  }
                }
                return user
              }).then(resolve, reject)
            },
          }
        },
      }
    },
    countDocuments: (...args) => User.countDocuments(...args),
  }
  const service = createUserService({ UserModel: failingModel })

  await assert.rejects(service.updateRole(String(admin._id), 'Engineer'), /Injected failure/)
  assert.equal((await User.findById(admin._id)).role, 'Admin')
})

test('MongoDB integration: the unique email index rejects concurrent duplicates', async () => {
  const create = (name) => new User({ name, email: 'same@example.com', password: 'Correct-Horse-Battery-7!' }).save()
  const outcomes = await Promise.allSettled([create('First User'), create('Second User')])

  assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
  const failure = outcomes.find((outcome) => outcome.status === 'rejected')
  assert.equal(failure.reason.code, 11000)
  assert.equal(await User.countDocuments({ email: 'same@example.com' }), 1)
})

test('MongoDB integration: concurrent bootstrap attempts create only one initial Admin', async () => {
  const baseEnv = {
    ADMIN_BOOTSTRAP_NAME: 'Initial Admin',
    ADMIN_BOOTSTRAP_PASSWORD: 'Correct-Horse-Battery-7!',
  }
  const outcomes = await Promise.allSettled([
    createInitialAdmin({ env: { ...baseEnv, ADMIN_BOOTSTRAP_EMAIL: 'first-admin@example.com' } }),
    createInitialAdmin({ env: { ...baseEnv, ADMIN_BOOTSTRAP_EMAIL: 'second-admin@example.com' } }),
  ])

  assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1, JSON.stringify(outcomes))
  assert.equal(outcomes.filter((outcome) => outcome.status === 'rejected').length, 1, JSON.stringify(outcomes))
  assert.equal(await User.countDocuments({ role: 'Admin' }), 1)
  assert.equal(await BootstrapAdminClaim.countDocuments({ _id: BOOTSTRAP_CLAIM_ID }), 1)
})

test('MongoDB integration: inactive accounts cannot log in or reuse an existing JWT', async () => {
  const inactive = await createUser({ name: 'Inactive User', email: 'inactive@example.com' })
  const active = await createUser({ name: 'Active User', email: 'active@example.com' })
  const inactiveCookie = await loginCookie(inactive.email)
  const activeCookie = await loginCookie(active.email)
  await User.updateOne({ _id: inactive._id }, { $set: { isActive: false } })

  const inactiveLogin = await request(app).post('/api/auth/login').send({
    email: inactive.email,
    password: 'Correct-Horse-Battery-7!',
  })
  const oldTokenRequest = await request(app).get('/api/auth/me').set('Cookie', inactiveCookie)
  const activeTokenRequest = await request(app).get('/api/auth/me').set('Cookie', activeCookie)

  assert.equal(inactiveLogin.status, 401)
  assert.equal(inactiveLogin.body.error.code, 'INVALID_CREDENTIALS')
  assert.equal(oldTokenRequest.status, 401)
  assert.equal(oldTokenRequest.body.error.code, 'UNAUTHORIZED')
  assert.equal(activeTokenRequest.status, 200)
  assert.equal(activeTokenRequest.body.user.isActive, true)
})

test('MongoDB integration: incident create, list, detail, and creation audit work together', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const cookie = await loginCookie(admin.email)
  const created = await createIncidentThroughApi(cookie)

  assert.equal(created.status, 201)
  assert.equal(created.body.incident.status, 'Open')
  assert.equal(created.body.incident.createdBy, String(admin._id))
  assert.equal(created.body.incident.assignedTo, null)
  assert.equal(created.body.incident.resolvedAt, null)

  const list = await request(app).get('/api/incidents').set('Cookie', cookie)
  const detail = await request(app).get(`/api/incidents/${created.body.incident.id}`).set('Cookie', cookie)
  assert.equal(list.status, 200)
  assert.equal(list.body.incidents.length, 1)
  assert.equal(detail.status, 200)
  assert.equal(detail.body.auditLog.length, 1)
  assert.equal(detail.body.auditLog[0].action, 'incident.created')
  assert.equal(detail.body.auditLog[0].actor.id, String(admin._id))
  assert.equal(await AuditLog.countDocuments({ incident: created.body.incident.id }), 1)
})

test('MongoDB integration: Viewer is read-only and Engineer updates only own or assigned incidents', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const engineer = await createUser({ name: 'Engineer One', email: 'engineer-one@example.com', role: 'Engineer' })
  const otherEngineer = await createUser({ name: 'Engineer Two', email: 'engineer-two@example.com', role: 'Engineer' })
  const viewer = await createUser({ name: 'Viewer One', email: 'viewer-one@example.com', role: 'Viewer' })
  const engineerCookie = await loginCookie(engineer.email)
  const adminCookie = await loginCookie(admin.email)
  const otherEngineerCookie = await loginCookie(otherEngineer.email)
  const viewerCookie = await loginCookie(viewer.email)

  const created = await createIncidentThroughApi(engineerCookie)
  assert.equal(created.status, 201)
  const ownUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', engineerCookie).send({ title: 'Payment API outage response' })
  const otherUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', otherEngineerCookie).send({ title: 'Unauthorized incident update' })
  const viewerUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', viewerCookie).send({ title: 'Viewer incident update' })
  const adminUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', adminCookie).send({ severity: 'P1' })
  const viewerCreate = await createIncidentThroughApi(viewerCookie)
  const viewerRead = await request(app).get(`/api/incidents/${created.body.incident.id}`).set('Cookie', viewerCookie)

  assert.equal(ownUpdate.status, 200)
  assert.equal(otherUpdate.status, 403)
  assert.equal(viewerUpdate.status, 403)
  assert.equal(viewerCreate.status, 403)
  assert.equal(viewerRead.status, 200)
  assert.equal(adminUpdate.status, 200)
  assert.equal(adminUpdate.body.incident.severity, 'P1')
})

test('MongoDB integration: content and severity changes record before-and-after values', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const cookie = await loginCookie(admin.email)
  const created = await createIncidentThroughApi(cookie)
  const updated = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', cookie).send({ title: 'Payment API degradation', severity: 'P1' })
  const detail = await request(app).get(`/api/incidents/${created.body.incident.id}`).set('Cookie', cookie)

  assert.equal(updated.status, 200)
  const contentEvent = detail.body.auditLog.find((event) => event.action === 'incident.updated')
  const severityEvent = detail.body.auditLog.find((event) => event.action === 'incident.severity_changed')
  assert.deepEqual(contentEvent.before, { title: 'Payment API unavailable' })
  assert.deepEqual(contentEvent.after, { title: 'Payment API degradation' })
  assert.deepEqual(severityEvent.before, { severity: 'P2' })
  assert.deepEqual(severityEvent.after, { severity: 'P1' })
})

test('MongoDB integration: invalid severity, status, and protected fields are rejected', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const cookie = await loginCookie(admin.email)
  const badSeverity = await createIncidentThroughApi(cookie, { severity: 'P0' })
  const spoofedActor = await createIncidentThroughApi(cookie, { createdBy: String(admin._id) })
  const created = await createIncidentThroughApi(cookie)
  const badSeverityUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', cookie).send({ severity: 'P5' })
  const badStatus = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', cookie).send({ status: 'Investigating' })
  const badTransition = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', cookie).send({ status: 'Resolved' })
  const protectedUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', cookie).send({ createdBy: String(admin._id) })

  assert.equal(badSeverity.status, 400)
  assert.equal(spoofedActor.status, 400)
  assert.equal(badSeverityUpdate.status, 400)
  assert.equal(badStatus.status, 400)
  assert.equal(badTransition.status, 409)
  assert.equal(badTransition.body.error.code, 'INVALID_STATUS_TRANSITION')
  assert.equal(protectedUpdate.status, 400)
  assert.equal(await AuditLog.countDocuments({ incident: created.body.incident.id }), 1)
})

test('MongoDB integration: lifecycle advances in order and stamps resolvedAt', async () => {
  const engineer = await createUser({ name: 'Engineer One', email: 'engineer-one@example.com', role: 'Engineer' })
  const cookie = await loginCookie(engineer.email)
  const created = await createIncidentThroughApi(cookie)
  const incidentId = created.body.incident.id
  let resolvedAt

  for (const status of ['Acknowledged', 'In Progress', 'Resolved', 'Closed']) {
    const response = await request(app).patch(`/api/incidents/${incidentId}`)
      .set('Cookie', cookie).send({ status })
    assert.equal(response.status, 200)
    assert.equal(response.body.incident.status, status)
    if (status === 'Resolved') {
      assert.ok(response.body.incident.resolvedAt)
      resolvedAt = response.body.incident.resolvedAt
    }
  }
  const detail = await request(app).get(`/api/incidents/${incidentId}`).set('Cookie', cookie)
  const closedMutation = await request(app).patch(`/api/incidents/${incidentId}`)
    .set('Cookie', cookie).send({ description: 'A change after closure should fail.' })

  assert.equal(detail.body.incident.resolvedAt, resolvedAt)
  assert.equal(detail.body.auditLog.filter((event) => event.action === 'incident.status_changed').length, 4)
  assert.equal(closedMutation.status, 409)
  assert.equal(closedMutation.body.error.code, 'INCIDENT_CLOSED')
})

test('MongoDB integration: Admin assignment accepts only active Engineers and audits changes', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const engineer = await createUser({ name: 'Engineer One', email: 'engineer-one@example.com', role: 'Engineer' })
  const viewer = await createUser({ name: 'Viewer One', email: 'viewer-one@example.com', role: 'Viewer' })
  const inactiveEngineer = await createUser({ name: 'Inactive Engineer', email: 'inactive@example.com', role: 'Engineer' })
  await User.updateOne({ _id: inactiveEngineer._id }, { $set: { isActive: false } })
  const cookie = await loginCookie(admin.email)
  const engineerCookie = await loginCookie(engineer.email)
  const created = await createIncidentThroughApi(cookie)
  const assigned = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', cookie).send({ assignedTo: String(engineer._id) })
  const invalidRole = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', cookie).send({ assignedTo: String(viewer._id) })
  const inactive = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', cookie).send({ assignedTo: String(inactiveEngineer._id) })
  const missing = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', cookie).send({ assignedTo: String(new mongoose.Types.ObjectId()) })
  const engineerAssign = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', engineerCookie).send({ assignedTo: String(engineer._id) })
  const massAssignment = await request(app).patch(`/api/incidents/${created.body.incident.id}/assign`)
    .set('Cookie', cookie).send({ assignedTo: String(engineer._id), createdBy: String(engineer._id) })
  const engineerUpdate = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', engineerCookie).send({ description: 'The assigned Engineer updated the investigation.' })
  const detail = await request(app).get(`/api/incidents/${created.body.incident.id}`).set('Cookie', cookie)

  assert.equal(assigned.status, 200)
  assert.equal(assigned.body.incident.assignedTo, String(engineer._id))
  assert.equal(invalidRole.status, 400)
  assert.equal(invalidRole.body.error.code, 'INVALID_ASSIGNEE')
  assert.equal(inactive.status, 400)
  assert.equal(missing.status, 400)
  assert.equal(missing.body.error.code, 'INVALID_ASSIGNEE')
  assert.equal(engineerAssign.status, 403)
  assert.equal(massAssignment.status, 400)
  assert.equal(engineerUpdate.status, 200)
  const assignmentEvent = detail.body.auditLog.find((event) => event.action === 'incident.assigned')
  assert.equal(assignmentEvent.before.assignedTo, null)
  assert.equal(assignmentEvent.after.assignedTo, String(engineer._id))
})

test('MongoDB integration: audit records are read-only through the API and model', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const cookie = await loginCookie(admin.email)
  const created = await createIncidentThroughApi(cookie)
  const detail = await request(app).get(`/api/incidents/${created.body.incident.id}`).set('Cookie', cookie)
  const event = detail.body.auditLog[0]
  const apiEdit = await request(app).patch(`/api/incidents/${created.body.incident.id}/audit/${event.id}`)
    .set('Cookie', cookie).send({ action: 'incident.updated' })
  const apiDelete = await request(app).delete(`/api/incidents/${created.body.incident.id}/audit`)
    .set('Cookie', cookie)

  assert.equal(apiEdit.status, 404)
  assert.equal(apiDelete.status, 404)
  await assert.rejects(
    AuditLog.updateOne({ _id: event.id }, { $set: { action: 'incident.updated' } }),
    (error) => error.status === 405 && error.code === 'AUDIT_LOG_IMMUTABLE',
  )
  const auditDocument = await AuditLog.findById(event.id)
  await assert.rejects(
    auditDocument.deleteOne(),
    (error) => error.status === 405 && error.code === 'AUDIT_LOG_IMMUTABLE',
  )
  await assert.rejects(
    AuditLog.bulkWrite([{ deleteOne: { filter: { _id: event.id } } }]),
    (error) => error.status === 405 && error.code === 'AUDIT_LOG_IMMUTABLE',
  )
  assert.equal((await AuditLog.findById(event.id)).action, 'incident.created')
})

test('MongoDB integration: audit failure rolls back incident creation', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  class FailingAuditLog extends AuditLog {
    async save() {
      throw new Error('Injected audit creation failure.')
    }
  }
  const service = createIncidentsService({ AuditLogModel: FailingAuditLog })

  await assert.rejects(service.create({
    title: 'Payment API unavailable',
    description: 'Requests to the primary payment endpoint are failing.',
    severity: 'P2',
  }, { id: String(admin._id), role: 'Admin' }), /Injected audit creation failure/)
  assert.equal(await Incident.countDocuments({}), 0)
  assert.equal(await AuditLog.countDocuments({}), 0)
})

test('MongoDB integration: comments are incident-scoped, attributed, and appended to activity', async () => {
  const engineer = await createUser({ name: 'Engineer One', email: 'engineer-one@example.com', role: 'Engineer' })
  const otherEngineer = await createUser({ name: 'Engineer Two', email: 'engineer-two@example.com', role: 'Engineer' })
  const viewer = await createUser({ name: 'Viewer One', email: 'viewer-one@example.com', role: 'Viewer' })
  const engineerCookie = await loginCookie(engineer.email)
  const otherEngineerCookie = await loginCookie(otherEngineer.email)
  const viewerCookie = await loginCookie(viewer.email)
  const incident = await createIncidentThroughApi(engineerCookie)
  const incidentId = incident.body.incident.id

  const posted = await request(app).post(`/api/incidents/${incidentId}/comments`)
    .set('Cookie', engineerCookie).send({ body: '  We have identified the failing dependency.  ' })
  const viewerRead = await request(app).get(`/api/incidents/${incidentId}/comments`)
    .set('Cookie', viewerCookie)
  const viewerPost = await request(app).post(`/api/incidents/${incidentId}/comments`)
    .set('Cookie', viewerCookie).send({ body: 'Viewer cannot post.' })
  const unrelatedEngineerPost = await request(app).post(`/api/incidents/${incidentId}/comments`)
    .set('Cookie', otherEngineerCookie).send({ body: 'Not assigned to this incident.' })
  const detail = await request(app).get(`/api/incidents/${incidentId}`).set('Cookie', viewerCookie)

  assert.equal(posted.status, 201)
  assert.equal(posted.body.comment.body, 'We have identified the failing dependency.')
  assert.equal(posted.body.comment.author.id, String(engineer._id))
  assert.equal(viewerRead.status, 200)
  assert.equal(viewerRead.body.comments.length, 1)
  assert.equal(viewerPost.status, 403)
  assert.equal(unrelatedEngineerPost.status, 403)
  assert.equal(detail.body.auditLog.at(-1).action, 'incident.comment_added')
  assert.deepEqual(detail.body.auditLog.at(-1).after, { commentId: posted.body.comment.id })
})

test('MongoDB integration: comment audit failure rolls back comment creation', async () => {
  const admin = await createUser({ name: 'Admin One', email: 'admin-one@example.com', role: 'Admin' })
  const cookie = await loginCookie(admin.email)
  const incident = await createIncidentThroughApi(cookie)
  class FailingAuditLog extends AuditLog {
    async save() {
      throw new Error('Injected comment audit failure.')
    }
  }
  const service = createCommentsService({ AuditLogModel: FailingAuditLog })

  await assert.rejects(service.create(
    incident.body.incident.id,
    { body: 'A comment that should roll back.' },
    { id: String(admin._id), role: 'Admin' },
  ), /Injected comment audit failure/)
  assert.equal(await Comment.countDocuments({ incident: incident.body.incident.id }), 0)
  assert.equal(await AuditLog.countDocuments({ incident: incident.body.incident.id }), 1)
})

test('MongoDB integration: end-to-end incident response is visible to a Viewer and dashboard', async () => {
  const engineer = await createUser({ name: 'Engineer One', email: 'engineer-one@example.com', role: 'Engineer' })
  const viewer = await createUser({ name: 'Viewer One', email: 'viewer-one@example.com', role: 'Viewer' })
  const engineerCookie = await loginCookie(engineer.email)
  const viewerCookie = await loginCookie(viewer.email)

  const created = await createIncidentThroughApi(engineerCookie)
  const advanced = await request(app).patch(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', engineerCookie).send({ status: 'Acknowledged' })
  const postedComment = await request(app).post(`/api/incidents/${created.body.incident.id}/comments`)
    .set('Cookie', engineerCookie).send({ body: 'Mitigation is underway with the database team.' })
  const detail = await request(app).get(`/api/incidents/${created.body.incident.id}`)
    .set('Cookie', viewerCookie)
  const comments = await request(app).get(`/api/incidents/${created.body.incident.id}/comments`)
    .set('Cookie', viewerCookie)
  const dashboard = await request(app).get('/api/incidents/summary').set('Cookie', viewerCookie)

  assert.equal(advanced.status, 200)
  assert.equal(postedComment.status, 201)
  assert.equal(detail.status, 200)
  assert.equal(detail.body.incident.status, 'Acknowledged')
  assert.deepEqual(detail.body.auditLog.map((event) => event.action), [
    'incident.created',
    'incident.status_changed',
    'incident.comment_added',
  ])
  assert.equal(comments.status, 200)
  assert.equal(comments.body.comments[0].body, 'Mitigation is underway with the database team.')
  assert.equal(comments.body.comments[0].author.id, String(engineer._id))
  assert.equal(dashboard.status, 200)
  assert.equal(dashboard.body.summary.total, 1)
  assert.equal(dashboard.body.summary.active, 1)
  assert.equal(dashboard.body.summary.statusCounts.Acknowledged, 1)
  assert.equal(dashboard.body.summary.openBySeverity.P2, 1)
})
