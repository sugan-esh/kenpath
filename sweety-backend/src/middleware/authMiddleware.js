const jwt = require('jsonwebtoken')

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Authentication required. Please provide a valid Bearer token.',
    })
  }

  const token = authHeader.slice(7).trim()
  if (!token) {
    return res.status(401).json({
      message: 'Authentication token is missing.',
    })
  }

  const secret = process.env.JWT_SECRET
  if (!secret) {
    return res.status(500).json({
      message: 'Server authentication is not configured.',
    })
  }

  try {
    const decoded = jwt.verify(token, secret)
    req.user = {
      id: decoded.sub,
      email: decoded.email,
    }
    return next()
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired authentication token.',
    })
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

function errorHandler(err, _req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Invalid JSON request body.',
    })
  }

  const statusCode = err.statusCode || 500
  const message =
    statusCode >= 500 ? 'Internal server error.' : err.message || 'Request failed.'

  if (statusCode >= 500) {
    console.error('Unhandled server error:', err)
  }

  return res.status(statusCode).json({ message })
}

module.exports = {
  requireAuth,
  notFoundHandler,
  errorHandler,
}
