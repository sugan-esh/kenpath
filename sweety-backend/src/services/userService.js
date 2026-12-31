const db = require('../config/db')

const PROFILE_SELECT_COLUMNS = `
  id,
  name,
  email,
  phone_number,
  TO_CHAR(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  glucose_unit,
  email_notifications,
  daily_reading_reminder,
  created_at,
  updated_at
`

const ALLOWED_UPDATE_COLUMNS = new Set([
  'name',
  'email',
  'phone_number',
  'date_of_birth',
  'glucose_unit',
  'email_notifications',
  'daily_reading_reminder',
])

function formatUserProfile(row) {
  return {
    id: row.id,
    name: row.name,
    fullName: row.name,
    email: row.email,
    phoneNumber: row.phone_number || '',
    dateOfBirth: row.date_of_birth || '',
    accountStatus: 'Active',
    preferences: {
      glucoseUnit: row.glucose_unit || 'mg/dL',
      emailNotifications: Boolean(row.email_notifications),
      dailyReadingReminder: Boolean(row.daily_reading_reminder),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function getUserProfileById(userId) {
  const result = await db.query(
    `SELECT ${PROFILE_SELECT_COLUMNS}
     FROM users
     WHERE id = $1`,
    [userId],
  )
  return result.rows[0] ? formatUserProfile(result.rows[0]) : null
}

async function findEmailConflict(email, excludeUserId) {
  const result = await db.query(
    `SELECT id
     FROM users
     WHERE LOWER(email) = LOWER($1) AND id <> $2`,
    [email, excludeUserId],
  )
  return result.rows.length > 0
}

async function updateUserProfile(userId, updates) {
  const entries = Object.entries(updates).filter(([column]) =>
    ALLOWED_UPDATE_COLUMNS.has(column),
  )

  if (entries.length === 0) {
    return getUserProfileById(userId)
  }

  const setClauses = []
  const params = []

  entries.forEach(([column, value], index) => {
    setClauses.push(`${column} = $${index + 1}`)
    params.push(value)
  })

  setClauses.push('updated_at = NOW()')
  params.push(userId)

  const result = await db.query(
    `UPDATE users
     SET ${setClauses.join(', ')}
     WHERE id = $${params.length}
     RETURNING ${PROFILE_SELECT_COLUMNS}`,
    params,
  )

  return result.rows[0] ? formatUserProfile(result.rows[0]) : null
}

async function getUserPasswordHashById(userId) {
  const result = await db.query(
    `SELECT id, password
     FROM users
     WHERE id = $1`,
    [userId],
  )
  return result.rows[0] || null
}

async function updateUserPassword(userId, passwordHash) {
  const result = await db.query(
    `UPDATE users
     SET password = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id`,
    [passwordHash, userId],
  )
  return result.rows[0] || null
}

module.exports = {
  formatUserProfile,
  getUserProfileById,
  findEmailConflict,
  updateUserProfile,
  getUserPasswordHashById,
  updateUserPassword,
}
