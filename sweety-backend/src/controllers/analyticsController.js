const { buildAnalyticsSnapshot } = require('../services/analyticsService')
const { generateInsights } = require('../services/insightService')
const { validateWindowDays } = require('../validators/analyticsValidator')

async function getDashboard(req, res) {
  const validation = validateWindowDays(req.query, 14)
  if (!validation.isValid) {
    return res.status(400).json({
      message: validation.errors.days,
      errors: validation.errors,
    })
  }

  const snapshot = await buildAnalyticsSnapshot({
    userId: req.user.id,
    days: validation.days,
  })
  const { insights } = generateInsights(snapshot)

  return res.status(200).json({
    window: snapshot.window,
    unit: snapshot.unit,
    stats: snapshot.stats,
    previousStats: snapshot.previousStats,
    averageDelta: snapshot.averageDelta,
    distribution: snapshot.distribution,
    slotPatterns: snapshot.slotPatterns,
    dailyTrend: snapshot.dailyTrend,
    todayCheckIn: snapshot.todayCheckIn,
    recentReadings: snapshot.recentReadings,
    safetyAlerts: snapshot.safetyAlerts,
    topInsights: insights.slice(0, 2),
  })
}

async function getInsights(req, res) {
  const validation = validateWindowDays(req.query, 14)
  if (!validation.isValid) {
    return res.status(400).json({
      message: validation.errors.days,
      errors: validation.errors,
    })
  }

  const snapshot = await buildAnalyticsSnapshot({
    userId: req.user.id,
    days: validation.days,
  })
  const generated = generateInsights(snapshot)

  return res.status(200).json({
    window: snapshot.window,
    unit: snapshot.unit,
    stats: snapshot.stats,
    distribution: snapshot.distribution,
    safetyAlerts: snapshot.safetyAlerts,
    ...generated,
  })
}

module.exports = {
  getDashboard,
  getInsights,
}
