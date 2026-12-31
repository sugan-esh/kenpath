const db = require('../config/db')
const {
  TIME_SLOTS,
  TIME_SLOT_LABELS,
  getTodayDateString,
} = require('../validators/readingValidator')

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
    ELSE 5
  END
`

function shiftDate(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + deltaDays)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function roundOne(val) {
  return Math.round(val * 10) / 10
}

function quantile(sortedValues, p) {
  if (sortedValues.length === 0) return null
  if (sortedValues.length === 1) return sortedValues[0]
  const index = (sortedValues.length - 1) * p
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) return sortedValues[lower]
  return roundOne(
    sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (index - lower),
  )
}

function computeDistribution(values) {
  const total = values.length
  const counts = {
    veryLow: 0, // < 54 mg/dL (Level 2 hypoglycemia)
    low: 0, // 54 - 69 mg/dL (Level 1 hypoglycemia)
    inRange: 0, // 70 - 180 mg/dL (ADA standard target range)
    high: 0, // 181 - 250 mg/dL (Level 1 hyperglycemia)
    veryHigh: 0, // > 250 mg/dL (Level 2 hyperglycemia)
  }

  for (const v of values) {
    if (v < 54) counts.veryLow += 1
    else if (v < 70) counts.low += 1
    else if (v <= 180) counts.inRange += 1
    else if (v <= 250) counts.high += 1
    else counts.veryHigh += 1
  }

  const pct = (count) => (total > 0 ? roundOne((count / total) * 100) : 0)

  return {
    total,
    veryLow: { count: counts.veryLow, percent: pct(counts.veryLow) },
    low: { count: counts.low, percent: pct(counts.low) },
    inRange: { count: counts.inRange, percent: pct(counts.inRange) },
    high: { count: counts.high, percent: pct(counts.high) },
    veryHigh: { count: counts.veryHigh, percent: pct(counts.veryHigh) },
    timeBelowRangePercent: pct(counts.veryLow + counts.low),
    timeAboveRangePercent: pct(counts.high + counts.veryHigh),
  }
}

function computeCoreStats(values) {
  const count = values.length
  if (count === 0) {
    return {
      count: 0,
      average: null,
      median: null,
      min: null,
      max: null,
      stdDev: null,
      cvPercent: null,
      gmiPercent: null,
    }
  }

  const sorted = [...values].sort((a, b) => a - b)
  const sum = values.reduce((acc, v) => acc + v, 0)
  const mean = sum / count
  const variance =
    count > 1
      ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (count - 1)
      : 0
  const stdDev = Math.sqrt(variance)
  const cvPercent = mean > 0 ? roundOne((stdDev / mean) * 100) : 0
  // ADA / Bergenstal Glucose Management Indicator formula (only surfaced when >= 7 readings)
  const gmiPercent = count >= 7 ? roundOne(3.31 + 0.02392 * mean) : null

  return {
    count,
    average: roundOne(mean),
    median: quantile(sorted, 0.5),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    stdDev: roundOne(stdDev),
    cvPercent,
    gmiPercent,
  }
}

function isWeekendDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const dow = new Date(year, month - 1, day).getDay()
  return dow === 0 || dow === 6
}

function mapReadingRow(row) {
  return {
    id: row.id,
    readingDate: row.reading_date,
    timeSlot: row.time_slot,
    timeSlotLabel: TIME_SLOT_LABELS[row.time_slot] || row.time_slot,
    value: Number(row.value),
    unit: 'mg/dL',
  }
}

function detectSafetyAlerts(readings) {
  const alerts = []
  const veryLow = readings.filter((r) => r.value < 54)
  const low = readings.filter((r) => r.value >= 54 && r.value < 70)
  const veryHigh = readings.filter((r) => r.value > 250)

  if (veryLow.length > 0) {
    const latest = veryLow[0]
    alerts.push({
      id: 'safety-very-low',
      severity: 'critical',
      title: 'Very low reading detected (< 54 mg/dL)',
      message: `${veryLow.length} reading${veryLow.length === 1 ? '' : 's'} below 54 mg/dL recorded in this window (most recent: ${latest.value} mg/dL on ${latest.readingDate}, ${latest.timeSlotLabel}). Very low blood glucose can be serious — please follow your care plan and consult a healthcare professional promptly.`,
      count: veryLow.length,
      latestReading: latest,
    })
  } else if (low.length > 0) {
    const latest = low[0]
    alerts.push({
      id: 'safety-low',
      severity: 'warning',
      title: 'Low reading detected (54–69 mg/dL)',
      message: `${low.length} reading${low.length === 1 ? '' : 's'} below 70 mg/dL recorded in this window (most recent: ${latest.value} mg/dL on ${latest.readingDate}, ${latest.timeSlotLabel}). Consider reviewing low patterns with your healthcare provider.`,
      count: low.length,
      latestReading: latest,
    })
  }

  if (veryHigh.length > 0) {
    const latest = veryHigh[0]
    alerts.push({
      id: 'safety-very-high',
      severity: 'warning',
      title: 'Very high reading detected (> 250 mg/dL)',
      message: `${veryHigh.length} reading${veryHigh.length === 1 ? '' : 's'} above 250 mg/dL recorded in this window (most recent: ${latest.value} mg/dL on ${latest.readingDate}, ${latest.timeSlotLabel}). If elevated values persist, consider checking in with your healthcare provider.`,
      count: veryHigh.length,
      latestReading: latest,
    })
  }

  return alerts
}

async function fetchReadingsBetween(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} DESC, id DESC`,
    [userId, startDate, endDate],
  )
  return result.rows.map(mapReadingRow)
}

async function buildAnalyticsSnapshot({ userId, days = 14 }) {
  const today = getTodayDateString()
  const startDate = shiftDate(today, -(days - 1))
  const prevEndDate = shiftDate(startDate, -1)
  const prevStartDate = shiftDate(prevEndDate, -(days - 1))

  const [currentReadings, previousReadings, todayReadings, recentResult] =
    await Promise.all([
      fetchReadingsBetween(userId, startDate, today),
      fetchReadingsBetween(userId, prevStartDate, prevEndDate),
      fetchReadingsBetween(userId, today, today),
      db.query(
        `SELECT id, reading_date::text AS reading_date, time_slot, value, created_at, updated_at
         FROM glucose_readings
         WHERE user_id = $1
         ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} DESC, id DESC
         LIMIT 5`,
        [userId],
      ),
    ])

  const values = currentReadings.map((r) => r.value)
  const prevValues = previousReadings.map((r) => r.value)

  const stats = computeCoreStats(values)
  const prevStats = computeCoreStats(prevValues)
  const distribution = computeDistribution(values)

  const expectedReadings = days * TIME_SLOTS.length
  const coveragePercent =
    expectedReadings > 0
      ? Math.min(100, roundOne((currentReadings.length / expectedReadings) * 100))
      : 0

  const averageDelta =
    stats.average !== null && prevStats.average !== null
      ? roundOne(stats.average - prevStats.average)
      : null

  // AGP-style slot summary with quantiles for the 4 structured slots
  const slotPatterns = TIME_SLOTS.map((slot) => {
    const slotValues = currentReadings
      .filter((r) => r.timeSlot === slot)
      .map((r) => r.value)
      .sort((a, b) => a - b)

    if (slotValues.length === 0) {
      return {
        timeSlot: slot,
        label: TIME_SLOT_LABELS[slot],
        count: 0,
        expected: days,
        average: null,
        min: null,
        q1: null,
        median: null,
        q3: null,
        max: null,
      }
    }

    const sum = slotValues.reduce((acc, v) => acc + v, 0)
    return {
      timeSlot: slot,
      label: TIME_SLOT_LABELS[slot],
      count: slotValues.length,
      expected: days,
      average: roundOne(sum / slotValues.length),
      min: slotValues[0],
      q1: quantile(slotValues, 0.25),
      median: quantile(slotValues, 0.5),
      q3: quantile(slotValues, 0.75),
      max: slotValues[slotValues.length - 1],
    }
  })

  // Weekday vs weekend split
  const weekdayValues = currentReadings
    .filter((r) => !isWeekendDate(r.readingDate))
    .map((r) => r.value)
  const weekendValues = currentReadings
    .filter((r) => isWeekendDate(r.readingDate))
    .map((r) => r.value)

  const weekdayStats = computeCoreStats(weekdayValues)
  const weekendStats = computeCoreStats(weekendValues)

  // Daily trend (ascending)
  const dailyMap = new Map()
  for (const r of currentReadings) {
    const bucket = dailyMap.get(r.readingDate) || []
    bucket.push(r.value)
    dailyMap.set(r.readingDate, bucket)
  }
  const dailyTrend = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayVals]) => ({
      date,
      count: dayVals.length,
      average: roundOne(dayVals.reduce((acc, v) => acc + v, 0) / dayVals.length),
      min: Math.min(...dayVals),
      max: Math.max(...dayVals),
    }))

  // Data reliability / confidence level
  let confidence = 'low'
  if (currentReadings.length >= 20 && coveragePercent >= 50) {
    confidence = 'high'
  } else if (currentReadings.length >= 8) {
    confidence = 'moderate'
  }

  // Today's check-in slots
  const todaySlotMap = new Map(todayReadings.map((r) => [r.timeSlot, r]))
  const todayCheckIn = {
    date: today,
    completedCount: todayReadings.length,
    totalSlots: TIME_SLOTS.length,
    slots: TIME_SLOTS.map((slot) => {
      const reading = todaySlotMap.get(slot)
      return {
        timeSlot: slot,
        label: TIME_SLOT_LABELS[slot],
        reading: reading || null,
      }
    }),
  }

  const recentReadings = recentResult.rows.map(mapReadingRow)
  const safetyAlerts = detectSafetyAlerts(currentReadings)

  return {
    window: {
      days,
      startDate,
      endDate: today,
      previousStartDate: prevStartDate,
      previousEndDate: prevEndDate,
      expectedReadings,
      coveragePercent,
      isReliable: currentReadings.length >= 8 && coveragePercent >= 35,
      confidence,
    },
    unit: 'mg/dL',
    stats,
    previousStats: prevStats,
    averageDelta,
    distribution,
    slotPatterns,
    weekdayVsWeekend: {
      weekday: weekdayStats,
      weekend: weekendStats,
    },
    dailyTrend,
    todayCheckIn,
    recentReadings,
    safetyAlerts,
    currentReadings,
  }
}

module.exports = {
  buildAnalyticsSnapshot,
  computeCoreStats,
  computeDistribution,
  detectSafetyAlerts,
}
