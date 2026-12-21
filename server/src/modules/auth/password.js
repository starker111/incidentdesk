const bcrypt = require('bcryptjs')

const BCRYPT_ROUNDS = 12

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

function comparePassword(candidate, hashedPassword) {
  return bcrypt.compare(candidate, hashedPassword)
}

module.exports = { hashPassword, comparePassword }
