#!/usr/bin/env node

/**
 * Setup script for follow-up cron job
 * This script helps configure the cron job for automated follow-ups
 */

const fs = require('fs')
const path = require('path')

console.log('🕐 Setting up follow-up cron job...')

// Create a simple cron runner script
const cronScript = `#!/bin/bash

# Follow-up cron job runner
# This script should be called every 15 minutes

# Set environment variables
export NODE_ENV=production
export DATABASE_URL="${process.env.DATABASE_URL}"
export EMAIL_USER="${process.env.EMAIL_USER}"
export EMAIL_APP_PASSWORD="${process.env.EMAIL_APP_PASSWORD}"
export GEMINI_API_KEY="${process.env.GEMINI_API_KEY}"
export CRON_SECRET="${process.env.CRON_SECRET || 'your-secret-key'}"

# Change to project directory
cd "${process.cwd()}"

# Run the follow-up cron job
curl -X POST \\
  -H "Authorization: Bearer ${process.env.CRON_SECRET || 'your-secret-key'}" \\
  -H "Content-Type: application/json" \\
  "${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/cron/followups"

echo "Follow-up cron job completed at $(date)"
`

// Write the cron script
const scriptPath = path.join(process.cwd(), 'scripts', 'run-followups.sh')
fs.writeFileSync(scriptPath, cronScript)
fs.chmodSync(scriptPath, '755')

console.log('✅ Cron script created at:', scriptPath)
console.log('')
console.log('📋 Next steps:')
console.log('1. Add this to your crontab (run every 15 minutes):')
console.log(`   */15 * * * * ${scriptPath}`)
console.log('')
console.log('2. Or use a service like Vercel Cron or GitHub Actions')
console.log('')
console.log('3. Set the CRON_SECRET environment variable for security')
console.log('')
console.log('4. Test the cron job manually:')
console.log(`   curl -X POST -H "Authorization: Bearer ${process.env.CRON_SECRET || 'your-secret-key'}" ${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/cron/followups`)
