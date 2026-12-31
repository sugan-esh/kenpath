const { Pool } = require('pg')

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.DB_SSL === 'true'
          ? { rejectUnauthorized: false }
          : undefined,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'sweety_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      connectionTimeoutMillis: 5000,
    }

const pool = new Pool(poolConfig)

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message)
})

function describeDbError(error) {
  const host = process.env.DB_HOST || 'localhost'
  const port = process.env.DB_PORT || '5432'
  const dbName = process.env.DB_NAME || 'sweety_db'
  const user = process.env.DB_USER || 'postgres'

  switch (error.code) {
    case 'ECONNREFUSED':
      return `Cannot reach PostgreSQL at ${host}:${port}. Ensure the PostgreSQL service is running and DB_PORT matches its listening port.`
    case '28P01':
      return `Authentication failed for PostgreSQL user "${user}". Double-check DB_PASSWORD in .env.`
    case '3D000':
      return `Database "${dbName}" does not exist on ${host}:${port}. Create it with: CREATE DATABASE ${dbName};`
    case 'ENOTFOUND':
      return `PostgreSQL host "${host}" could not be resolved. Check DB_HOST in .env.`
    case 'ETIMEDOUT':
      return `Connection to PostgreSQL at ${host}:${port} timed out. Check firewall and network settings.`
    default:
      return error.message || 'Unknown PostgreSQL connection error.'
  }
}

async function connectDB() {
  let client
  try {
    client = await pool.connect()
    await client.query('SELECT NOW()')
    console.log('PostgreSQL connected successfully.')
  } catch (error) {
    const details = describeDbError(error)
    const wrapped = new Error(details)
    wrapped.code = error.code
    throw wrapped
  } finally {
    if (client) {
      client.release()
    }
  }
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  connectDB,
}
