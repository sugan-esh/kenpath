const { after, before, describe, it } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

const app = require('../src/app')
const db = require('../src/config/db')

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

describe('Users Profile & Security API', () => {
  let server
  let baseUrl
  let userA
  let userB
  const createdEmails = []

  before(async () => {
    await db.connectDB()
    server = app.listen(0)
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}/api`

    const stamp = Date.now()
    const emailA = `profile_a_${stamp}@example.com`
    const emailB = `profile_b_${stamp}@example.com`
    createdEmails.push(emailA, emailB)

    const regA = await apiRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Alice Carter',
        email: emailA,
        password: 'OldPassword#123',
      }),
    })
    assert.equal(regA.status, 201)
    userA = { token: regA.body.token, id: regA.body.user.id, email: emailA }

    const regB = await apiRequest(baseUrl, '/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Bob Smith',
        email: emailB,
        password: 'BobPassword#123',
      }),
    })
    assert.equal(regB.status, 201)
    userB = { token: regB.body.token, id: regB.body.user.id, email: emailB }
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

  it('rejects unauthenticated requests on all user profile endpoints', async () => {
    const checks = [
      await apiRequest(baseUrl, '/users/profile', { method: 'GET' }),
      await apiRequest(baseUrl, '/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'Hacker' }),
      }),
      await apiRequest(baseUrl, '/users/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: 'x',
          newPassword: 'NewPassword#123',
          confirmPassword: 'NewPassword#123',
        }),
      }),
    ]

    for (const res of checks) {
      assert.equal(res.status, 401)
    }
  })

  it('returns the authenticated user profile without exposing password hash', async () => {
    const res = await apiRequest(baseUrl, '/users/profile', {
      method: 'GET',
      headers: { Authorization: `Bearer ${userA.token}` },
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.user.id, userA.id)
    assert.equal(res.body.user.fullName, 'Alice Carter')
    assert.equal(res.body.user.email, userA.email)
    assert.equal(res.body.user.accountStatus, 'Active')
    assert.equal(res.body.user.preferences.glucoseUnit, 'mg/dL')
    assert.equal(res.body.user.preferences.emailNotifications, true)
    assert.equal(res.body.user.preferences.dailyReadingReminder, true)
    assert.equal('password' in res.body.user, false)
  })

  it('updates personal details and preferences while ignoring unapproved fields', async () => {
    const updatedEmail = `profile_a_updated_${Date.now()}@example.com`
    createdEmails.push(updatedEmail)

    const res = await apiRequest(baseUrl, '/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        id: userB.id, // Attempted user ID injection must be ignored
        password: 'hacked-password', // Unapproved field must be ignored
        fullName: 'Alice M. Carter',
        email: updatedEmail,
        phoneNumber: '+1 (555) 234-5678',
        dateOfBirth: '1992-05-14',
        preferences: {
          glucoseUnit: 'mg/dL',
          emailNotifications: false,
          dailyReadingReminder: true,
        },
      }),
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.user.id, userA.id)
    assert.equal(res.body.user.fullName, 'Alice M. Carter')
    assert.equal(res.body.user.email, updatedEmail)
    assert.equal(res.body.user.phoneNumber, '+1 (555) 234-5678')
    assert.equal(res.body.user.dateOfBirth, '1992-05-14')
    assert.equal(res.body.user.preferences.emailNotifications, false)
    assert.equal(res.body.user.preferences.dailyReadingReminder, true)
    assert.equal('password' in res.body.user, false)
    assert.ok(res.body.token, 'should return refreshed JWT when email changes')

    userA.token = res.body.token
    userA.email = updatedEmail

    // Verify User B was untouched
    const bobRes = await apiRequest(baseUrl, '/users/profile', {
      method: 'GET',
      headers: { Authorization: `Bearer ${userB.token}` },
    })
    assert.equal(bobRes.status, 200)
    assert.equal(bobRes.body.user.fullName, 'Bob Smith')
  })

  it('rejects duplicate email address updates with 409', async () => {
    const res = await apiRequest(baseUrl, '/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ email: userB.email.toUpperCase() }),
    })

    assert.equal(res.status, 409)
    assert.ok(res.body.errors?.email)
  })

  it('validates invalid profile fields and unsupported glucose unit', async () => {
    const badProfile = await apiRequest(baseUrl, '/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        fullName: 'A',
        email: 'not-an-email',
        phoneNumber: 'abc',
        dateOfBirth: '2999-01-01',
        glucoseUnit: 'mmol/L',
      }),
    })

    assert.equal(badProfile.status, 400)
    assert.ok(badProfile.body.errors?.fullName)
    assert.ok(badProfile.body.errors?.email)
    assert.ok(badProfile.body.errors?.phoneNumber)
    assert.ok(badProfile.body.errors?.dateOfBirth)
    assert.ok(badProfile.body.errors?.glucoseUnit)
  })

  it('validates and updates password securely with bcrypt', async () => {
    const wrongCurrent = await apiRequest(baseUrl, '/users/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        currentPassword: 'WrongPassword#1',
        newPassword: 'NewPassword#456',
        confirmPassword: 'NewPassword#456',
      }),
    })
    assert.equal(wrongCurrent.status, 400)

    const mismatch = await apiRequest(baseUrl, '/users/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        currentPassword: 'OldPassword#123',
        newPassword: 'NewPassword#456',
        confirmPassword: 'DifferentPassword#456',
      }),
    })
    assert.equal(mismatch.status, 400)

    const tooShort = await apiRequest(baseUrl, '/users/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        currentPassword: 'OldPassword#123',
        newPassword: 'short',
        confirmPassword: 'short',
      }),
    })
    assert.equal(tooShort.status, 400)

    const success = await apiRequest(baseUrl, '/users/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        currentPassword: 'OldPassword#123',
        newPassword: 'NewPassword#456',
        confirmPassword: 'NewPassword#456',
      }),
    })
    assert.equal(success.status, 200)
    assert.equal('password' in success.body, false)

    // Old password must no longer work
    const oldLogin = await apiRequest(baseUrl, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userA.email, password: 'OldPassword#123' }),
    })
    assert.equal(oldLogin.status, 401)

    // New password must succeed
    const newLogin = await apiRequest(baseUrl, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userA.email, password: 'NewPassword#456' }),
    })
    assert.equal(newLogin.status, 200)
    assert.ok(newLogin.body.token)
  })
})
