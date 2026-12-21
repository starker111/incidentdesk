const mongoose = require('mongoose')
const { readConfig } = require('../src/config/env')
const User = require('../src/modules/users/user.model')
const BootstrapAdminClaim = require('../src/modules/users/bootstrapAdminClaim.model')
const { validateRegistration, safeUser } = require('../src/modules/auth/auth.service')

const BOOTSTRAP_CLAIM_ID = 'initial-admin'

async function createInitialAdmin({ env = process.env, UserModel = User, ClaimModel = BootstrapAdminClaim, mongo = mongoose } = {}) {
  const values = validateRegistration({
    name: env.ADMIN_BOOTSTRAP_NAME,
    email: env.ADMIN_BOOTSTRAP_EMAIL,
    password: env.ADMIN_BOOTSTRAP_PASSWORD,
  })

  // MongoDB cannot create collections for the first time from inside a transaction.
  await UserModel.init()
  await ClaimModel.init()

  const session = await mongo.startSession()
  let createdAdmin
  try {
    await session.withTransaction(async () => {
      // The claim's unique _id serializes bootstrap attempts at the database level.
      await new ClaimModel({ _id: BOOTSTRAP_CLAIM_ID, email: values.email }).save({ session })

      const existingAdmin = await UserModel.countDocuments({ role: 'Admin' }).session(session)
      if (existingAdmin > 0) {
        throw new Error('An Admin already exists. Use the Admin user management API for role changes.')
      }

      const existingUser = await UserModel.findOne({ email: values.email }).session(session)
      if (existingUser) {
        throw new Error('That email already belongs to a user; choose another bootstrap email.')
      }

      const admin = new UserModel({ ...values, role: 'Admin' })
      await admin.save({ session })
      createdAdmin = admin
    }, {
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
      readPreference: 'primary',
    })
  } catch (error) {
    if (error?.code === 11000 && (error.keyPattern?._id || error.keyValue?._id === BOOTSTRAP_CLAIM_ID)) {
      throw new Error('Initial Admin bootstrap has already completed or another attempt won the race.')
    }
    throw error
  } finally {
    await session.endSession()
  }

  return safeUser(createdAdmin)
}

async function bootstrapAdmin(env = process.env) {
  const config = readConfig(env)
  await mongoose.connect(config.mongodbUri)
  try {
    const admin = await createInitialAdmin({ env })
    console.info(`Created the initial Admin account for ${admin.email}.`)
    return admin
  } finally {
    await mongoose.disconnect()
  }
}

if (require.main === module) {
  bootstrapAdmin().catch((error) => {
    console.error(`Admin bootstrap failed: ${error.message}`)
    process.exitCode = 1
  })
}

module.exports = { bootstrapAdmin, createInitialAdmin, BOOTSTRAP_CLAIM_ID }
