const { buildAnalyticsSnapshot } = require('../services/analyticsService')
const { generateInsights } = require('../services/insightService')
const { chatWithSweetyAi } = require('../services/geminiService')
const userService = require('../services/userService')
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
    aiEnabled: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    ...generated,
  })
}

async function chatWithAi(req, res) {
  const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
  if (!rawMessage) {
    return res.status(400).json({
      message: 'Please enter a message to ask Sweety AI.',
    })
  }
  if (rawMessage.length > 1000) {
    return res.status(400).json({
      message: 'Message must be 1000 characters or fewer.',
    })
  }

  const validation = validateWindowDays({ days: req.body?.days }, 14)
  if (!validation.isValid) {
    return res.status(400).json({
      message: validation.errors.days,
      errors: validation.errors,
    })
  }

  const [snapshot, user] = await Promise.all([
    buildAnalyticsSnapshot({
      userId: req.user.id,
      days: validation.days,
    }),
    userService.getUserProfileById(req.user.id),
  ])

  const result = await chatWithSweetyAi({
    message: rawMessage,
    history: req.body?.history,
    snapshot,
    user,
  })

  return res.status(200).json({
    ...result,
    window: snapshot.window,
  })
}

module.exports = {
  getDashboard,
  getInsights,
  chatWithAi,
}
