const express = require('express')
const cors = require('cors')
const authRoutes = require('./routes/authRoutes')
const readingRoutes = require('./routes/readingRoutes')
const userRoutes = require('./routes/userRoutes')
const reportRoutes = require('./routes/reportRoutes')
const analyticsController = require('./controllers/analyticsController')
const { requireAuth, notFoundHandler, errorHandler } = require('./middleware/authMiddleware')

const app = express()

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173'

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  }),
)
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'sweety-backend',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/readings', readingRoutes)
app.use('/api/users', userRoutes)
app.use('/api/reports', reportRoutes)
app.get('/api/dashboard', requireAuth, analyticsController.getDashboard)
app.get('/api/insights', requireAuth, analyticsController.getInsights)
app.post('/api/insights/chat', requireAuth, analyticsController.chatWithAi)

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app
