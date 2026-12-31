const db = require('../config/db')

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
    ELSE 5
  END
`

function formatReading(row) {
  return {
    id: row.id,
    readingDate: row.reading_date,
    timeSlot: row.time_slot,
    value: row.value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function findDuplicateSlot({ userId, readingDate, timeSlot, excludeId = null }) {
  const params = [userId, readingDate, timeSlot]
  let sql = `
    SELECT id
    FROM glucose_readings
    WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3
  `
  if (excludeId !== null) {
    params.push(excludeId)
    sql += ` AND id <> $4`
  }
  const result = await db.query(sql, params)
  return result.rows[0] || null
}

async function countReadingsForDate({ userId, readingDate, excludeId = null }) {
  const params = [userId, readingDate]
  let sql = `
    SELECT COUNT(*)::int AS count
    FROM glucose_readings
    WHERE user_id = $1 AND reading_date = $2
  `
  if (excludeId !== null) {
    params.push(excludeId)
    sql += ` AND id <> $3`
  }
  const result = await db.query(sql, params)
  return result.rows[0].count
}

async function createReading({ userId, readingDate, timeSlot, value }) {
  const result = await db.query(
    `INSERT INTO glucose_readings (user_id, reading_date, time_slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at`,
    [userId, readingDate, timeSlot, value],
  )
  return formatReading(result.rows[0])
}

async function listReadings({ userId, date, timeSlot, page, limit }) {
  const conditions = ['user_id = $1']
  const params = [userId]

  if (date) {
    params.push(date)
    conditions.push(`reading_date = $${params.length}`)
  }

  if (timeSlot) {
    params.push(timeSlot)
    conditions.push(`time_slot = $${params.length}`)
  }

  const whereClause = conditions.join(' AND ')

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM glucose_readings WHERE ${whereClause}`,
    params,
  )
  const total = countResult.rows[0].total
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const offset = (page - 1) * limit

  const dataParams = [...params, limit, offset]
  const dataResult = await db.query(
    `SELECT id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at
     FROM glucose_readings
     WHERE ${whereClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} DESC, id DESC
     LIMIT $${dataParams.length - 1}
     OFFSET $${dataParams.length}`,
    dataParams,
  )

  return {
    readings: dataResult.rows.map(formatReading),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  }
}

async function getReadingById({ id, userId }) {
  const result = await db.query(
    `SELECT id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at
     FROM glucose_readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId],
  )
  return result.rows[0] ? formatReading(result.rows[0]) : null
}

async function updateReading({ id, userId, readingDate, timeSlot, value }) {
  const result = await db.query(
    `UPDATE glucose_readings
     SET reading_date = $1,
         time_slot = $2,
         value = $3,
         updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at`,
    [readingDate, timeSlot, value, id, userId],
  )
  return result.rows[0] ? formatReading(result.rows[0]) : null
}

async function deleteReading({ id, userId }) {
  const result = await db.query(
    `DELETE FROM glucose_readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [id, userId],
  )
  return result.rows[0] || null
}

module.exports = {
  findDuplicateSlot,
  countReadingsForDate,
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
}
