const { after, before, describe, it } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

const app = require('../src/app')
const db = require('../src/config/db')
const { getTodayDateString } = require('../src/validators/readingValidator')

function shiftDate(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + deltaDays)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

async function jsonRequest(baseUrl, urlPath, options = {}) {
  const response = await fetch(`${baseUrl}${urlPath}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const body = await response.json()
  return { status: response.status, body }
}

describe('Dashboard & AI Insights API', () => {
  let server
  let baseUrl
  let userA
  let userB
  const createdEmails = []
  const today = getTodayDateString()

  before(async () => {
    await db.connectDB()
    server = app.listen(0)
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}/api`

    const stamp = Date.now()
    const emailA = `analytics_a_${stamp}@example.com`
    const emailB = `analytics_b_${stamp}@example.com`
    createdEmails.push(emailA, emailB)

    const regA = await jsonRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Elena Cruz',
        email: emailA,
        password: 'Password#123',
      }),
    })
    assert.equal(regA.status, 201)
    userA = { token: regA.body.token, id: regA.body.user.id }

    const regB = await jsonRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Noah Brooks',
        email: emailB,
        password: 'Password#123',
      }),
    })
    assert.equal(regB.status, 201)
    userB = { token: regB.body.token, id: regB.body.user.id }

    // Seed 8 readings for User A inside 14d window including a critical low (50) and high (260)
    const seeds = [
      { readingDate: today, timeSlot: 'MORNING', value: 95 },
      { readingDate: today, timeSlot: 'AFTER_BREAKFAST', value: 155 },
      { readingDate: today, timeSlot: 'AFTER_LUNCH', value: 170 },
      { readingDate: shiftDate(today, -1), timeSlot: 'MORNING', value: 50 }, // < 54 critical
      { readingDate: shiftDate(today, -1), timeSlot: 'AFTER_DINNER', value: 260 }, // > 250 warning
      { readingDate: shiftDate(today, -2), timeSlot: 'MORNING', value: 100 },
      { readingDate: shiftDate(today, -2), timeSlot: 'AFTER_LUNCH', value: 150 },
      { readingDate: shiftDate(today, -3), timeSlot: 'AFTER_DINNER', value: 140 },
    ]
    for (const item of seeds) {
      const res = await jsonRequest(baseUrl, '/readings', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}` },
        body: JSON.stringify(item),
      })
      assert.equal(res.status, 201)
    }

    // Seed User B reading to confirm strict isolation
    const bRes = await jsonRequest(baseUrl, '/readings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ readingDate: today, timeSlot: 'MORNING', value: 400 }),
    })
    assert.equal(bRes.status, 201)
  })

  after(async () => {
    for (const email of createdEmails) {
      await db.query('DELETE FROM users WHERE LOWER(email) = LOWER($1)', [email])
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
    await db.pool.end()
  })

  it('rejects unauthenticated requests and invalid windows', async () => {
    const unauthDash = await jsonRequest(baseUrl, '/dashboard')
    assert.equal(unauthDash.status, 401)

    const unauthInsights = await jsonRequest(baseUrl, '/insights')
    assert.equal(unauthInsights.status, 401)

    const badDash = await jsonRequest(baseUrl, '/dashboard?days=45', {
      headers: { Authorization: `Bearer ${userA.token}` },
    })
    assert.equal(badDash.status, 400)

    const badInsights = await jsonRequest(baseUrl, '/insights?days=abc', {
      headers: { Authorization: `Bearer ${userA.token}` },
    })
    assert.equal(badInsights.status, 400)
  })

  it('computes ADA distribution, GMI, CV%, safety alerts, and isolates user data on dashboard', async () => {
    const res = await jsonRequest(baseUrl, '/dashboard?days=14', {
      headers: { Authorization: `Bearer ${userA.token}` },
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.stats.count, 8)
    assert.equal(res.body.stats.min, 50)
    assert.equal(res.body.stats.max, 260)
    assert.equal(res.body.stats.average, 140)
    assert.ok(res.body.stats.gmiPercent !== null)
    assert.ok(res.body.stats.cvPercent > 0)

    // 6 of 8 readings are in 70–180 => 75%
    assert.equal(res.body.distribution.inRange.count, 6)
    assert.equal(res.body.distribution.inRange.percent, 75)
    assert.equal(res.body.distribution.veryLow.count, 1)
    assert.equal(res.body.distribution.veryHigh.count, 1)

    // Safety alerts must trigger deterministically
    const alertIds = res.body.safetyAlerts.map((a) => a.id)
    assert.equal(alertIds.includes('safety-very-low'), true)
    assert.equal(alertIds.includes('safety-very-high'), true)

    // Today check-in should show 3 of 4 completed
    assert.equal(res.body.todayCheckIn.completedCount, 3)
    assert.equal(res.body.todayCheckIn.totalSlots, 4)

    // User B's 400 must never leak
    assert.equal(
      res.body.recentReadings.some((r) => r.value === 400),
      false,
    )
  })

  it('returns explainable safety-first insights, grounded Q&A, and clinician summary', async () => {
    const res = await jsonRequest(baseUrl, '/insights?days=14', {
      headers: { Authorization: `Bearer ${userA.token}` },
    })

    assert.equal(res.status, 200)
    assert.ok(res.body.insights.length >= 3)
    assert.equal(res.body.insights[0].category, 'safety')
    assert.ok(res.body.insights[0].evidence)
    assert.ok(res.body.insights[0].suggestion)
    assert.ok(res.body.quickQuestions.length >= 4)
    assert.match(res.body.clinicianSummary, /Sweety Blood Glucose Summary/)
    assert.match(res.body.clinicianSummary, /140 mg\/dL/)
  })
})
