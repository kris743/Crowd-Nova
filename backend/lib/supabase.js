/**
 * Supabase client — shared across all route files.
 * Simple explanation: creates ONE database connection used everywhere.
 */
const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })
require('dotenv').config()
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.SUPABASE_URL || 'https://xrcbgdndulomssfdulez.supabase.co'
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhyY2JnZG5kdWxvbXNzZmR1bGV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MDUxNTcsImV4cCI6MjExMTA4MTE1N30.q0Cy1w3dpufAGP5c6M0TH1wMRNjCz-zzxG8K8lqJ4eQ'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

module.exports = { supabase }
