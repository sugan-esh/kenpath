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
  return { status: response.status, body, headers: response.headers }
}

describe('Reports API — analytics, range filtering, PDF and CSV exports', () => {
  let server
  let baseUrl
  let userA
  let userB
  const createdEmails = []

  const today = getTodayDateString()
  const dayMinus1 = shiftDate(today, -1)
  const dayMinus2 = shiftDate(today, -2)
  const dayMinus40 = shiftDate(today, -40)
  const tomorrow = shiftDate(today, 1)

  before(async () => {
    await db.connectDB()
    server = app.listen(0)
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}/api`

    const stamp = Date.now()
    const emailA = `reports_a_${stamp}@example.com`
    const emailB = `reports_b_${stamp}@example.com`
    createdEmails.push(emailA, emailB)

    const regA = await jsonRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Maya Patel',
        email: emailA,
        password: 'Password#123',
      }),
    })
    assert.equal(regA.status, 201)
    userA = { token: regA.body.token, id: regA.body.user.id }

    const regB = await jsonRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Sam Lee',
        email: emailB,
        password: 'Password#123',
      }),
    })
    assert.equal(regB.status, 201)
    userB = { token: regB.body.token, id: regB.body.user.id }

    // Seed User A readings: 3 inside custom range [dayMinus2..today], 1 outside (dayMinus40)
    const seedA = [
      { readingDate: today, timeSlot: 'MORNING', value: 100 },
      { readingDate: today, timeSlot: 'AFTER_LUNCH', value: 140 },
      { readingDate: dayMinus1, timeSlot: 'MORNING', value: 110 },
      { readingDate: dayMinus40, timeSlot: 'AFTER_DINNER', value: 250 },
    ]
    for (const item of seedA) {
      const res = await jsonRequest(baseUrl, '/readings', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userA.token}` },
        body: JSON.stringify(item),
      })
      assert.equal(res.status, 201)
    }

    // Seed User B reading on today to verify strict isolation
    const resB = await jsonRequest(baseUrl, '/readings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ readingDate: today, timeSlot: 'MORNING', value: 333 }),
    })
    assert.equal(resB.status, 201)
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

  it('rejects unauthenticated requests on report and export endpoints', async () => {
    const endpoints = [
      '/reports?period=mtd',
      '/reports/export/pdf?period=mtd',
      '/reports/export/csv?period=mtd',
    ]
    for (const endpoint of endpoints) {
      const res = await fetch(`${baseUrl}${endpoint}`)
      assert.equal(res.status, 401)
    }
  })

  it('rejects invalid periods, future dates, and reversed custom ranges', async () => {
    const badChecks = [
      `/reports?period=yearly`,
      `/reports?period=daily&date=${tomorrow}`,
      `/reports?period=custom&startDate=${today}&endDate=${dayMinus2}`,
      `/reports?period=custom&startDate=not-a-date&endDate=${today}`,
      `/reports/export/csv?period=daily&date=${tomorrow}`,
      `/reports/export/pdf?period=custom&startDate=${today}&endDate=${dayMinus2}`,
    ]
    for (const url of badChecks) {
      const res = await jsonRequest(baseUrl, url, {
        headers: { Authorization: `Bearer ${userA.token}` },
      })
      assert.equal(res.status, 400, `Expected 400 for ${url}`)
    }
  })

  it('computes accurate summary, slot breakdown, daily trend, and excludes out-of-range and other users readings', async () => {
    const res = await jsonRequest(
      baseUrl,
      `/reports?period=custom&startDate=${dayMinus2}&endDate=${today}`,
      { headers: { Authorization: `Bearer ${userA.token}` } },
    )

    assert.equal(res.status, 200)
    assert.equal(res.body.period.daysCount, 3)
    assert.equal(res.body.period.expectedReadings, 12)
    assert.equal(res.body.summary.totalReadings, 3)
    assert.equal(res.body.summary.average, 116.7)
    assert.equal(res.body.summary.min, 100)
    assert.equal(res.body.summary.max, 140)
    assert.equal(res.body.summary.completionRate, 25)
    assert.equal(res.body.readings.length, 3)

    // Ensure neither out-of-range 250 nor User B's 333 leaked in
    const values = res.body.readings.map((r) => r.value)
    assert.equal(values.includes(250), false)
    assert.equal(values.includes(333), false)

    const morning = res.body.slotBreakdown.find((s) => s.timeSlot === 'MORNING')
    assert.equal(morning.count, 2)
    assert.equal(morning.average, 105)
    assert.equal(res.body.dailyTrend.length, 2)
  })

  it('exports CSV containing strictly the selected date range with UTF-8 BOM and headers', async () => {
    const response = await fetch(
      `${baseUrl}/reports/export/csv?period=custom&startDate=${dayMinus2}&endDate=${today}`,
      { headers: { Authorization: `Bearer ${userA.token}` } },
    )
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') || '', /text\/csv/i)
    assert.match(
      response.headers.get('content-disposition') || '',
      new RegExp(`sweety-readings-${dayMinus2}-to-${today}\\.csv`),
    )

    const rawBuffer = Buffer.from(await response.arrayBuffer())
    assert.deepEqual(
      [rawBuffer[0], rawBuffer[1], rawBuffer[2]],
      [0xef, 0xbb, 0xbf],
      'CSV response should start with raw UTF-8 BOM bytes',
    )
    const text = rawBuffer.toString('utf8')
    assert.equal(text.includes('Date,Time Slot,Slot Code,Glucose Value,Unit'), true)
    assert.equal(text.includes(dayMinus40), false)
    assert.equal(text.includes('250'), false)
    assert.equal(text.includes('333'), false)

    const dataLines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
    assert.equal(dataLines.length, 4) // 1 header + 3 readings in range
  })

  it('exports a valid downloadable PDF matching the selected date range', async () => {
    const response = await fetch(
      `${baseUrl}/reports/export/pdf?period=custom&startDate=${dayMinus2}&endDate=${today}`,
      { headers: { Authorization: `Bearer ${userA.token}` } },
    )
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') || '', /application\/pdf/i)
    assert.match(
      response.headers.get('content-disposition') || '',
      new RegExp(`sweety-report-${dayMinus2}-to-${today}\\.pdf`),
    )

    const buffer = Buffer.from(await response.arrayBuffer())
    assert.ok(buffer.length > 500)
    assert.equal(buffer.subarray(0, 5).toString('utf8'), '%PDF-')
  })

  it('returns 404 when exporting a period with zero readings', async () => {
    const emptyDate = shiftDate(today, -15)
    const csvRes = await jsonRequest(baseUrl, `/reports/export/csv?period=daily&date=${emptyDate}`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })
    assert.equal(csvRes.status, 404)

    const pdfRes = await jsonRequest(baseUrl, `/reports/export/pdf?period=daily&date=${emptyDate}`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    })
    assert.equal(pdfRes.status, 404)
  })
})
