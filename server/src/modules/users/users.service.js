const mongoose = require('mongoose')
const UserModelDefault = require('./user.model')
const AdminRoleGuard = require('./adminRoleGuard.model')
const roles = UserModelDefault.roles
const { safeUser } = require('../auth/auth.service')
const { httpError } = require('../../utils/httpError')

const ADMIN_ROLE_GUARD_ID = 'admin-role-change'

function createUserService({
  UserModel = UserModelDefault,
  GuardModel = AdminRoleGuard,
  startSession = () => mongoose.startSession(),
} = {}) {
  async function listUsers() {
    const users = await UserModel.find().sort({ createdAt: -1 })
    return users.map(safeUser)
  }

  async function updateRole(userId, role) {
    if (!mongoose.isValidObjectId(userId)) {
      throw httpError(400, 'VALIDATION_ERROR', 'User ID is invalid.')
    }
    if (!roles.includes(role)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Role must be Admin, Engineer, or Viewer.')
    }

    await GuardModel.init()
    try {
      await GuardModel.updateOne(
        { _id: ADMIN_ROLE_GUARD_ID },
        { $setOnInsert: { revision: 0 } },
        { upsert: true },
      )
    } catch (error) {
      // Concurrent first use can race on the guard's unique _id. The winner created it.
      if (error?.code !== 11000) throw error
    }

    const session = await startSession()
    let updatedUser
    try {
      await session.withTransaction(async () => {
        // All role changes write this shared row. Concurrent transactions therefore
        // conflict, and the retry re-checks the Admin count from a fresh snapshot.
        await GuardModel.updateOne(
          { _id: ADMIN_ROLE_GUARD_ID },
          { $inc: { revision: 1 } },
          { session },
        )
        const user = await UserModel.findById(userId).session(session)
        if (!user) {
          throw httpError(404, 'USER_NOT_FOUND', 'User was not found.')
        }
        if (user.role === role) {
          updatedUser = user
          return
        }
        if (user.role === 'Admin' && role !== 'Admin') {
          const adminCount = await UserModel.countDocuments({ role: 'Admin' }).session(session)
          if (adminCount <= 1) {
            throw httpError(409, 'LAST_ADMIN_REQUIRED', 'The last Admin cannot be demoted.')
          }
        }
        user.role = role
        await user.save({ session })
        updatedUser = user
      }, {
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        readPreference: 'primary',
      })
    } finally {
      await session.endSession()
    }
    return safeUser(updatedUser)
  }

  return { listUsers, updateRole }
}

module.exports = { createUserService }
