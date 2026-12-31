const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') })
const db = require('../config/db')

async function runMigrations() {
  const migrationsDir = path.join(__dirname, 'migrations')
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  for (const file of files) {
    const filePath = path.join(migrationsDir, file)
    const sql = fs.readFileSync(filePath, 'utf8')
    await db.query(sql)
    console.log(`Applied migration: ${file}`)
  }

  const columns = await db.query(
    `SELECT column_name, data_type, is_nullable
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'glucose_readings'
     ORDER BY ordinal_position`,
  )
  console.log('glucose_readings columns:', columns.rows)
}

runMigrations()
  .catch((error) => {
    console.error('Migration failed:', error.code || '', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await db.pool.end()
  })
