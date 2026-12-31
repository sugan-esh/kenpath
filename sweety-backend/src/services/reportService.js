const db = require('../config/db')
const { TIME_SLOTS, TIME_SLOT_LABELS } = require('../validators/readingValidator')

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
    ELSE 5
  END
`

function roundOne(value) {
  return Math.round(value * 10) / 10
}

async function generateReportData({ userId, period }) {
  const { startDate, endDate, expectedReadings } = period

  const result = await db.query(
    `SELECT id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} DESC, id DESC`,
    [userId, startDate, endDate],
  )

  const readings = result.rows.map((row) => ({
    id: row.id,
    readingDate: row.reading_date,
    timeSlot: row.time_slot,
    timeSlotLabel: TIME_SLOT_LABELS[row.time_slot] || row.time_slot,
    value: Number(row.value),
    unit: 'mg/dL',
  }))

  const totalReadings = readings.length
  let average = null
  let min = null
  let max = null
  let lowestReading = null
  let highestReading = null

  if (totalReadings > 0) {
    let sum = 0
    for (const reading of readings) {
      sum += reading.value
      if (min === null || reading.value < min) {
        min = reading.value
        lowestReading = {
          value: reading.value,
          readingDate: reading.readingDate,
          timeSlot: reading.timeSlot,
          timeSlotLabel: reading.timeSlotLabel,
        }
      }
      if (max === null || reading.value > max) {
        max = reading.value
        highestReading = {
          value: reading.value,
          readingDate: reading.readingDate,
          timeSlot: reading.timeSlot,
          timeSlotLabel: reading.timeSlotLabel,
        }
      }
    }
    average = roundOne(sum / totalReadings)
  }

  const slotBuckets = new Map()
  for (const slot of TIME_SLOTS) {
    slotBuckets.set(slot, [])
  }
  for (const reading of readings) {
    const bucket = slotBuckets.get(reading.timeSlot)
    if (bucket) {
      bucket.push(reading.value)
    }
  }

  const slotBreakdown = TIME_SLOTS.map((slot) => {
    const values = slotBuckets.get(slot) || []
    if (values.length === 0) {
      return {
        timeSlot: slot,
        label: TIME_SLOT_LABELS[slot],
        count: 0,
        average: null,
        min: null,
        max: null,
      }
    }
    const sum = values.reduce((acc, val) => acc + val, 0)
    return {
      timeSlot: slot,
      label: TIME_SLOT_LABELS[slot],
      count: values.length,
      average: roundOne(sum / values.length),
      min: Math.min(...values),
      max: Math.max(...values),
    }
  })

  const dailyBuckets = new Map()
  for (const reading of readings) {
    const bucket = dailyBuckets.get(reading.readingDate) || []
    bucket.push(reading.value)
    dailyBuckets.set(reading.readingDate, bucket)
  }

  const dailyTrend = Array.from(dailyBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => {
      const sum = values.reduce((acc, val) => acc + val, 0)
      return {
        date,
        count: values.length,
        average: roundOne(sum / values.length),
        min: Math.min(...values),
        max: Math.max(...values),
      }
    })

  const completionRate =
    expectedReadings > 0
      ? Math.min(100, Math.round((totalReadings / expectedReadings) * 100))
      : 0

  return {
    period,
    unit: 'mg/dL',
    summary: {
      totalReadings,
      expectedReadings,
      completionRate,
      average,
      min,
      max,
      lowestReading,
      highestReading,
    },
    slotBreakdown,
    dailyTrend,
    readings,
  }
}

module.exports = {
  generateReportData,
}
