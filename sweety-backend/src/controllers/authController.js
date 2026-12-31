const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const db = require('../config/db')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SALT_ROUNDS = 12

function signToken(user) {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    const error = new Error('JWT_SECRET is not configured in environment variables.')
    error.statusCode = 500
    throw error
  }

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
  )
}

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    fullName: row.name,
    email: row.email,
    createdAt: row.created_at,
  }
}

async function register(req, res) {
  const rawName =
    typeof req.body?.fullName === 'string'
      ? req.body.fullName
      : typeof req.body?.name === 'string'
        ? req.body.name
        : ''
  const name = rawName.trim()
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!name || name.length < 2) {
    return res.status(400).json({
      message: 'Full name must be at least 2 characters.',
    })
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({
      message: 'Please provide a valid email address.',
    })
  }

  if (!password || password.length < 8) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters.',
    })
  }

  const existing = await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [email])
  if (existing.rows.length > 0) {
    return res.status(409).json({
      message: 'An account with this email already exists.',
    })
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

  try {
    const result = await db.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    )

    const user = formatUser(result.rows[0])
    const token = signToken(user)

    return res.status(201).json({
      message: 'Account created successfully.',
      user,
      token,
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }
    throw error
  }
}

async function login(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and password are required.',
    })
  }

  const result = await db.query(
    `SELECT id, name, email, password, created_at
     FROM users
     WHERE LOWER(email) = $1`,
    [email],
  )

  if (result.rows.length === 0) {
    return res.status(401).json({
      message: 'Invalid email or password.',
    })
  }

  const row = result.rows[0]
  const isMatch = await bcrypt.compare(password, row.password)

  if (!isMatch) {
    return res.status(401).json({
      message: 'Invalid email or password.',
    })
  }

  const user = formatUser(row)
  const token = signToken(user)

  return res.status(200).json({
    message: 'Signed in successfully.',
    user,
    token,
  })
}

async function getMe(req, res) {
  const result = await db.query(
    `SELECT id, name, email, created_at
     FROM users
     WHERE id = $1`,
    [req.user.id],
  )

  if (result.rows.length === 0) {
    return res.status(404).json({
      message: 'User not found.',
    })
  }

  return res.status(200).json({
    user: formatUser(result.rows[0]),
  })
}

module.exports = {
  register,
  login,
  getMe,
}
