const mongoose = require('mongoose')

async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('A MongoDB URI is required to connect to the database.')
  }

  await mongoose.connect(uri)
  console.info('Connected to MongoDB.')
}

module.exports = { connectDatabase }
