#!/usr/bin/env node

/**
 * Quick setup script for Neon database
 * This will help you configure everything for Neon
 */

const fs = require('fs')
const path = require('path')

function createEnvExample() {
  const envContent = `# Neon Database Configuration
# Replace with your actual Neon credentials
DATABASE_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"

# Email Configuration (Gmail)
EMAIL_USER="your-email@gmail.com"
EMAIL_APP_PASSWORD="your-16-character-app-password"
`

  const envPath = path.join(process.cwd(), '.env.local')
  
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, envContent)
    console.log('✅ Created .env.local file with Neon configuration')
  } else {
    console.log('⚠️  .env.local already exists - please update it manually')
  }
}

function showNextSteps() {
  console.log('\n🚀 Next Steps:')
  console.log('1. Update .env.local with your Neon credentials')
  console.log('2. Run: npx prisma generate')
  console.log('3. Run: npx prisma db push')
  console.log('4. Run: npm run migrate (to test connection)')
  console.log('5. Deploy to Vercel with environment variables set')
  console.log('\n📋 Vercel Environment Variables to set:')
  console.log('- DATABASE_URL')
  console.log('- DIRECT_URL')
  console.log('- EMAIL_USER')
  console.log('- EMAIL_APP_PASSWORD')
}

console.log('🔧 Setting up Neon database configuration...')
createEnvExample()
showNextSteps()
