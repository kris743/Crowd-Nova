/**
 * SIMHASTHA SMART — Node.js + Express Backend
 *
 * Simple explanation:
 * - Express is the web server framework (like FastAPI but for Node.js)
 * - This file is the main entry point
 * - It loads all route files and starts listening on port 8000
 *
 * To start: node server.js
 */

const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '.env') })
require('dotenv').config()
const express = require('express')
const cors    = require('cors')
const fs      = require('fs')

const app  = express()
const PORT = process.env.PORT || 8000

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  methods: ['GET','POST','PUT','DELETE','PATCH'],
  allowedHeaders: ['Content-Type','Authorization'],
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files (photos, videos)
const uploadsDir = path.join(__dirname, 'uploads')
fs.mkdirSync(path.join(uploadsDir, 'photos'), { recursive: true })
fs.mkdirSync(path.join(uploadsDir, 'videos'), { recursive: true })
app.use('/uploads', express.static(uploadsDir))

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/auth',         require('./routes/auth'))
app.use('/crowd-alerts', require('./routes/crowdAlerts'))
app.use('/navigation',   require('./routes/navigation'))
app.use('/visitors',     require('./routes/visitors'))
app.use('/scanner',      require('./routes/scanner'))
app.use('/dashboard',    require('./routes/dashboard'))
app.use('/emergency',    require('./routes/emergency'))
app.use('/ambulance',    require('./routes/ambulance'))
app.use('/lost-found',   require('./routes/lostFound'))
app.use('/events',       require('./routes/events'))
app.use('/visitor-chat', require('./routes/visitorChat'))

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status:   'online',
    project:  'SIMHASTHA SMART',
    version:  '2.0.0',
    runtime:  'Node.js + Express',
    database: 'Supabase PostgreSQL',
    docs:     'Routes: /visitors /scanner /dashboard /emergency /ambulance /lost-found',
  })
})

app.get('/health', async (req, res) => {
  const { supabase } = require('./lib/supabase')
  try {
    const { count } = await supabase.from('visitors').select('*', { count: 'exact', head: true })
    res.json({ status: 'healthy', database: 'connected', visitors: count })
  } catch (e) {
    res.status(500).json({ status: 'degraded', error: e.message })
  }
})

// ── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('\n🏛️  SIMHASTHA SMART API (Node.js)')
  console.log(`🚀  Server running at   http://localhost:${PORT}`)
  console.log(`💾  Database:           Supabase PostgreSQL`)
  console.log(`📡  Frontend expects:   http://localhost:5173`)
  console.log(`\n✅  Ready!\n`)
})
