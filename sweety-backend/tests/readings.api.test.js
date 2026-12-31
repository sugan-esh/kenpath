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

async function apiRequest(baseUrl, urlPath, options = {}) {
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

describe('Readings API — validation, CRUD, and user isolation', () => {
  let server
  let baseUrl
  let userA
  let userB
  const createdEmails = []
  const today = getTodayDateString()
  const yesterday = shiftDate(today, -1)
  const tomorrow = shiftDate(today, 1)

  before(async () => {
    await db.connectDB()
    server = app.listen(0)
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}/api`

    const stamp = Date.now()
    const emailA = `readings_a_${stamp}@example.com`
    const emailB = `readings_b_${stamp}@example.com`
    createdEmails.push(emailA, emailB)

    const regA = await apiRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName: 'User Alpha', email: emailA, password: 'Password#123' }),
    })
    assert.equal(regA.status, 201)
    userA = { token: regA.body.token, id: regA.body.user.id }

    const regB = await apiRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName: 'User Beta', email: emailB, password: 'Password#123' }),
    })
    assert.equal(regB.status, 201)
    userB = { token: regB.body.token, id: regB.body.user.id }
  })

  after(async () => {
    for (const email of createdEmails) {
      await db.query('DELETE FROM users WHERE email = $1', [email])
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
    await db.pool.end()
  })

  it('rejects unauthenticated requests on all reading endpoints', async () => {
    const checks = [
      await apiRequest(baseUrl, '/readings', { method: 'GET' }),
      await apiRequest(baseUrl, '/readings/1', { method: 'GET' }),
      await apiRequest(baseUrl, '/readings', {
        method: 'POST',
        body: JSON.stringify({ readingDate: today, timeSlot: 'MORNING', value: 100 }),
      }),
      await apiRequest(baseUrl, '/readings/1', {
        method: 'PUT',
        body: JSON.stringify({ readingDate: today, timeSlot: 'MORNING', value: 110 }),
      }),
      await apiRequest(baseUrl, '/readings/1', { method: 'DELETE' }),
    ]

    for (const res of checks) {
      assert.equal(res.status, 401)
    }
  })

  it('rejects invalid glucose values, slots, and future dates', async () => {
    const authHeaders = { Authorization: `Bearer ${userA.token}` }

    const invalidCases = [
      { readingDate: today, timeSlot: 'MORNING', value: '' },
      { readingDate: today, timeSlot: 'MORNING', value: 102.5 },
      { readingDate: today, timeSlot: 'MORNING', value: 39 },
      { readingDate: today, timeSlot: 'MORNING', value: 601 },
      { readingDate: today, timeSlot: 'MIDNIGHT', value: 100 },
      { readingDate: tomorrow, timeSlot: 'MORNING', value: 100 },
    ]

    for (const payload of invalidCases) {
      const res = await apiRequest(baseUrl, '/readings', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload),
      })
      assert.equal(res.status, 400, `Expected 400 for payload ${JSON.stringify(payload)}`)
    }
  })

  it('creates valid readings, ignores spoofed user_id, and enforces duplicate slot limit', async () => {
    const authHeaders = { Authorization: `Bearer ${userA.token}` }

    // Attempt to spoof userB's ID — backend must ignore it and use JWT userA
    const createdMorning = await apiRequest(baseUrl, '/readings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        user_id: userB.id,
        userId: userB.id,
        readingDate: today,
        timeSlot: 'MORNING',
        value: 40, // min boundary
      }),
    })
    assert.equal(createdMorning.status, 201)
    assert.equal(createdMorning.body.reading.value, 40)

    // Duplicate slot on same day must fail with 409
    const duplicate = await apiRequest(baseUrl, '/readings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        readingDate: today,
        timeSlot: 'MORNING',
        value: 105,
      }),
    })
    assert.equal(duplicate.status, 409)

    // Fill remaining 3 slots (including max boundary 600)
    const remaining = [
      { readingDate: today, timeSlot: 'AFTER_BREAKFAST', value: 132 },
      { readingDate: today, timeSlot: 'AFTER_LUNCH', value: 124 },
      { readingDate: today, timeSlot: 'AFTER_DINNER', value: 600 },
    ]
    for (const entry of remaining) {
      const res = await apiRequest(baseUrl, '/readings', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(entry),
      })
      assert.equal(res.status, 201)
    }

    // Add one reading for yesterday to verify filtering & ordering
    const older = await apiRequest(baseUrl, '/readings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        readingDate: yesterday,
        timeSlot: 'MORNING',
        value: 96,
      }),
    })
    assert.equal(older.status, 201)

    // User B must see 0 readings (spoofed user_id ignored & isolated)
    const listB = await apiRequest(baseUrl, '/readings', {
      headers: { Authorization: `Bearer ${userB.token}` },
    })
    assert.equal(listB.status, 200)
    assert.equal(listB.body.readings.length, 0)
  })

  it('supports edit excluding self from duplicate check and blocks cross-slot collisions', async () => {
    const authHeaders = { Authorization: `Bearer ${userA.token}` }

    const listRes = await apiRequest(baseUrl, `/readings?date=${today}`, {
      headers: authHeaders,
    })
    assert.equal(listRes.status, 200)
    assert.equal(listRes.body.readings.length, 4)

    const morning = listRes.body.readings.find((r) => r.timeSlot === 'MORNING')
    assert.ok(morning)

    // Update same slot & date (must exclude current record from duplicate check)
    const selfUpdate = await apiRequest(baseUrl, `/readings/${morning.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        readingDate: today,
        timeSlot: 'MORNING',
        value: 98,
      }),
    })
    assert.equal(selfUpdate.status, 200)
    assert.equal(selfUpdate.body.reading.value, 98)

    // Moving MORNING onto already-occupied AFTER_LUNCH must return 409
    const collision = await apiRequest(baseUrl, `/readings/${morning.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        readingDate: today,
        timeSlot: 'AFTER_LUNCH',
        value: 112,
      }),
    })
    assert.equal(collision.status, 409)
  })

  it('supports date filter, timeSlot filter, latest-first ordering, and pagination', async () => {
    const authHeaders = { Authorization: `Bearer ${userA.token}` }

    const page1 = await apiRequest(baseUrl, '/readings?page=1&limit=2', {
      headers: authHeaders,
    })
    assert.equal(page1.status, 200)
    assert.equal(page1.body.readings.length, 2)
    assert.equal(page1.body.pagination.total, 5)
    assert.equal(page1.body.pagination.totalPages, 3)
    assert.equal(page1.body.readings[0].readingDate, today)
    assert.equal(page1.body.readings[0].timeSlot, 'AFTER_DINNER')

    const bySlot = await apiRequest(baseUrl, '/readings?timeSlot=MORNING', {
      headers: authHeaders,
    })
    assert.equal(bySlot.status, 200)
    assert.equal(bySlot.body.readings.length, 2)
    assert.equal(bySlot.body.readings[0].readingDate, today)
    assert.equal(bySlot.body.readings[1].readingDate, yesterday)
  })

  it('strictly isolates GET, PUT, and DELETE operations by reading owner', async () => {
    const authA = { Authorization: `Bearer ${userA.token}` }
    const authB = { Authorization: `Bearer ${userB.token}` }

    const listA = await apiRequest(baseUrl, `/readings?date=${today}`, { headers: authA })
    const targetId = listA.body.readings[0].id

    // User B cannot GET, PUT, or DELETE User A's record
    const getByB = await apiRequest(baseUrl, `/readings/${targetId}`, { headers: authB })
    assert.equal(getByB.status, 404)

    const putByB = await apiRequest(baseUrl, `/readings/${targetId}`, {
      method: 'PUT',
      headers: authB,
      body: JSON.stringify({ readingDate: today, timeSlot: 'MORNING', value: 150 }),
    })
    assert.equal(putByB.status, 404)

    const deleteByB = await apiRequest(baseUrl, `/readings/${targetId}`, {
      method: 'DELETE',
      headers: authB,
    })
    assert.equal(deleteByB.status, 404)

    // User A can still GET and DELETE their own record
    const getByA = await apiRequest(baseUrl, `/readings/${targetId}`, { headers: authA })
    assert.equal(getByA.status, 200)

    const deleteByA = await apiRequest(baseUrl, `/readings/${targetId}`, {
      method: 'DELETE',
      headers: authA,
    })
    assert.equal(deleteByA.status, 200)

    const afterDelete = await apiRequest(baseUrl, `/readings/${targetId}`, { headers: authA })
    assert.equal(afterDelete.status, 404)
  })
})
