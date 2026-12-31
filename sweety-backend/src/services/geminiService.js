const { generateInsights } = require('./insightService')

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest']
const MAX_HISTORY_TURNS = 10
const REQUEST_TIMEOUT_MS = 25000

const SWEETY_APP_INSTRUCTIONS = `
You are **Sweety AI**, a friendly, calm, concise assistant built into **Sweety – Blood Glucose Tracker**.

## About the Sweety Application (use this to help users navigate)
Sweety is a personal blood glucose tracking web app using **mg/dL** as its standard measurement unit.
Main sections in the top navigation tabs:
1. **Dashboard** (\`/\`): Overview of the user's glucose health with a 7d / 14d / 30d selector, deterministic safety alert banners (\`< 54\`, \`54–69\`, \`> 250 mg/dL\`), KPI cards (Time in Range 70–180 mg/dL, Average Glucose, ADA GMI Estimate, Variability CV%), 5-band ADA Time in Range bar, AGP-style Time-of-Day Pattern chart, Today's 4-slot Check-In card, Recent Readings, and Top Insights teaser.
2. **Readings** (Readings tab): Add, view, edit, and delete blood glucose readings. Each day has up to **4 structured time slots**:
   - \`Morning (fasting)\` (\`MORNING\`)
   - \`After breakfast\` (\`AFTER_BREAKFAST\`)
   - \`After lunch\` (\`AFTER_LUNCH\`)
   - \`After dinner\` (\`AFTER_DINNER\`)
   Valid values are whole integers between **40 and 600 mg/dL**. One reading per slot per day; future dates are not allowed. Users can filter history by date and time slot, and edit/delete via row actions.
3. **Reports** (\`/reports\`): Generate reports for **Daily**, **Current Month** (month-to-date), **Monthly**, or **Custom Range**. Includes summary stats, daily average trend chart, time slot breakdown, and readings table. Click the **Export** button to download strictly the selected date range as either:
   - **PDF Report** (recommended formatted summary & table for sharing with clinicians)
   - **CSV Readings** (raw spreadsheet data for Excel / Google Sheets)
4. **AI Insights** (\`/ai-insights\`): This chatbot! Explains the user's real glucose trends, answers questions about their readings, and helps them navigate Sweety.
5. **Profile** (\`/profile\`): View account status and initials avatar, edit **Personal Information** (full name, email, optional phone number, optional date of birth), change password under **Account Security** (bcrypt-secured, min 8 chars), manage **Preferences** (\`mg/dL\` unit, email notification & daily reading reminder toggles), and securely **Log out** with confirmation dialog.

## Safety & Accuracy Guardrails (strictly follow)
- **Non-diagnostic**: You are an informational wellness and tracking assistant, NOT a doctor. Never diagnose diabetes or any condition, never prescribe or adjust medications/insulin doses, and never present estimates (like GMI) as lab results.
- **Urgent safety**: If the user's data contains readings \`< 54 mg/dL\` (very low), \`54–69 mg/dL\` (low), or \`> 250 mg/dL\` (very high), or if they describe urgent symptoms, clearly advise following their care plan and contacting a healthcare professional promptly.
- **Strictly grounded**: ONLY cite numbers, dates, and slots present in the JSON data context provided below. NEVER invent or assume readings that are not in the data. If data coverage is low or empty, say so honestly.
- **Style**: Be warm, calm, concise, and easy to scan (short paragraphs or bullet points). Avoid alarmist or judgmental language.
`.trim()

function buildUserContextSummary(snapshot, user) {
  const {
    window,
    stats,
    previousStats,
    averageDelta,
    distribution,
    slotPatterns,
    weekdayVsWeekend,
    todayCheckIn,
    safetyAlerts,
    currentReadings,
  } = snapshot

  const { insights } = generateInsights(snapshot)

  return {
    userFirstName: (user?.fullName || user?.name || '').split(/\s+/)[0] || 'User',
    unit: 'mg/dL',
    analysisWindow: {
      days: window.days,
      startDate: window.startDate,
      endDate: window.endDate,
      expectedSlots: window.expectedReadings,
      loggedCount: stats.count,
      coveragePercent: window.coveragePercent,
      confidence: window.confidence,
    },
    statistics: {
      average: stats.average,
      median: stats.median,
      min: stats.min,
      max: stats.max,
      stdDev: stats.stdDev,
      variabilityCvPercent: stats.cvPercent,
      gmiEstimatePercent: stats.gmiPercent,
      previousWindowAverage: previousStats.average,
      averageDeltaVsPreviousWindow: averageDelta,
    },
    adaTimeInRange: {
      veryLowBelow54Pct: distribution.veryLow.percent,
      low54To69Pct: distribution.low.percent,
      inRange70To180Pct: distribution.inRange.percent,
      high181To250Pct: distribution.high.percent,
      veryHighAbove250Pct: distribution.veryHigh.percent,
      targetGoal: '>= 70% in 70-180 mg/dL, < 4% below 70, < 25% above 180, CV < 36%',
    },
    slotAverages: slotPatterns.map((s) => ({
      slot: s.label,
      count: s.count,
      average: s.average,
      min: s.min,
      max: s.max,
    })),
    weekdayVsWeekend: {
      weekdayAvg: weekdayVsWeekend.weekday.average,
      weekdayCount: weekdayVsWeekend.weekday.count,
      weekendAvg: weekdayVsWeekend.weekend.average,
      weekendCount: weekdayVsWeekend.weekend.count,
    },
    todayCheckIn: {
      date: todayCheckIn.date,
      completed: todayCheckIn.completedCount,
      totalSlots: todayCheckIn.totalSlots,
      slots: todayCheckIn.slots.map((s) => ({
        slot: s.label,
        value: s.reading ? s.reading.value : null,
      })),
    },
    safetyAlerts: safetyAlerts.map((a) => ({
      severity: a.severity,
      title: a.title,
      count: a.count,
      latestValue: a.latestReading?.value,
      latestDate: a.latestReading?.readingDate,
    })),
    keyDetectedPatterns: insights.map((i) => ({
      title: i.title,
      priority: i.priority,
      evidence: i.evidence,
    })),
    recentReadingsInWindow: currentReadings.slice(0, 20).map((r) => ({
      date: r.readingDate,
      slot: r.timeSlotLabel,
      value: r.value,
    })),
  }
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return []
  return rawHistory
    .filter(
      (turn) =>
        turn &&
        (turn.role === 'user' || turn.role === 'assistant' || turn.role === 'model') &&
        typeof turn.text === 'string' &&
        turn.text.trim().length > 0,
    )
    .slice(-MAX_HISTORY_TURNS)
    .map((turn) => ({
      role: turn.role === 'user' ? 'user' : 'model',
      parts: [{ text: turn.text.trim().slice(0, 2000) }],
    }))
}

async function callGeminiModel({ apiKey, model, systemText, contents }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemText }],
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 700,
        },
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      let errMsg = `Gemini API error (${response.status})`
      try {
        const errBody = await response.json()
        if (errBody?.error?.message) {
          errMsg = errBody.error.message
        }
      } catch {
        // Keep generic message
      }
      const err = new Error(errMsg)
      err.status = response.status
      throw err
    }

    const data = await response.json()
    const replyText = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim()

    if (!replyText) {
      throw new Error('Gemini returned an empty response.')
    }

    return replyText
  } finally {
    clearTimeout(timeout)
  }
}

function buildFallbackReply(message, snapshot) {
  const lower = message.toLowerCase()
  const { window, stats, distribution, slotPatterns } = snapshot

  if (lower.includes('export') || lower.includes('pdf') || lower.includes('csv')) {
    return (
      'To export your readings:\n' +
      '- Open the **Reports** tab.\n' +
      '- Choose your period (**Daily**, **Current Month**, **Monthly**, or **Custom Range**).\n' +
      '- Click **Export** and choose **PDF Report** (formatted) or **CSV Readings** (for Excel/spreadsheets).\n\n' +
      'Both export strictly the selected date range.'
    )
  }

  if (lower.includes('password') || lower.includes('profile') || lower.includes('logout')) {
    return (
      'Open the **Profile** tab to:\n' +
      '- Edit your name, email, phone number, and date of birth under **Personal Information**.\n' +
      '- Change your password under **Account Security** (minimum 8 characters).\n' +
      '- Manage preferences or safely **Log out** with confirmation.'
    )
  }

  if (stats.count === 0) {
    return `You don't have any readings logged in the last ${window.days} days (${window.startDate} to ${window.endDate}). Open the **Readings** tab and log a few entries — then ask me about your trends!`
  }

  const populated = slotPatterns.filter((s) => s.count > 0)
  const highest = populated.length
    ? [...populated].sort((a, b) => b.average - a.average)[0]
    : null

  return (
    `Here is a quick snapshot of your past **${window.days} days** (${stats.count} readings):\n` +
    `- **Average:** ${stats.average} mg/dL (range ${stats.min}–${stats.max} mg/dL)\n` +
    `- **Time in Range (70–180 mg/dL):** ${distribution.inRange.percent}%\n` +
    (highest ? `- **Highest slot:** ${highest.label} (${highest.average} mg/dL avg)\n` : '') +
    `\n*(Note: Live Gemini AI response is temporarily unavailable, so this summary is generated directly from your data.)*`
  )
}

async function chatWithSweetyAi({ message, history = [], snapshot, user }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()

  if (!apiKey) {
    return {
      reply: buildFallbackReply(message, snapshot),
      source: 'fallback',
      model: 'local-rules',
      warning: 'GEMINI_API_KEY is not configured.',
    }
  }

  const userContext = buildUserContextSummary(snapshot, user)
  const systemText = `${SWEETY_APP_INSTRUCTIONS}\n\n## Current Authenticated User's Real Data (JSON)\n\`\`\`json\n${JSON.stringify(userContext, null, 2)}\n\`\`\``

  const sanitizedHistory = sanitizeHistory(history)
  const contents = [
    ...sanitizedHistory,
    { role: 'user', parts: [{ text: message.trim() }] },
  ]

  const configuredModel = (process.env.GEMINI_MODEL || '').trim()
  const modelsToTry = configuredModel
    ? [configuredModel]
    : [...new Set([DEFAULT_MODEL, ...FALLBACK_MODELS])]

  let lastError = null
  for (const model of modelsToTry) {
    try {
      const reply = await callGeminiModel({ apiKey, model, systemText, contents })
      return {
        reply,
        source: 'gemini',
        model,
      }
    } catch (error) {
      lastError = error
      // Only try next fallback model on 404 (model not found / unavailable)
      if (error.status !== 404) {
        break
      }
    }
  }

  console.error('Gemini API call failed:', lastError?.message || lastError)
  return {
    reply: buildFallbackReply(message, snapshot),
    source: 'fallback',
    model: 'local-rules',
    warning: lastError?.message || 'Unable to reach Gemini API.',
  }
}

module.exports = {
  chatWithSweetyAi,
  SWEETY_APP_INSTRUCTIONS,
}
