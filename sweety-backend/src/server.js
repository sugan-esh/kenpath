require('dotenv').config()

const app = require('./app')
const { connectDB, pool } = require('./config/db')

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDB()
  } catch (error) {
    console.error('PostgreSQL connection failed:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
  }

  const server = app.listen(PORT, () => {
    console.log(`Sweety API running on port ${PORT}.`)
  })

  const shutdown = () => {
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

startServer()
