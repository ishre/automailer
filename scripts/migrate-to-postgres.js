#!/usr/bin/env node

/**
 * Migration script to help set up Neon database
 * Run this after setting up Neon DB
 */

const { PrismaClient } = require('@prisma/client')

async function migrate() {
  const prisma = new PrismaClient()
  
  try {
    console.log('🔄 Testing Neon database connection...')
    
    // Test connection
    await prisma.$connect()
    console.log('✅ Neon database connected successfully!')
    
    // Check if contacts table exists and is accessible
    const contactCount = await prisma.contact.count()
    console.log(`📊 Found ${contactCount} existing contacts`)
    
    // Test creating a sample contact
    const testContact = await prisma.contact.create({
      data: {
        name: 'Test Contact',
        email: 'test@example.com',
        company: 'Test Company',
        role: 'Tester',
        status: 'Not Sent'
      }
    })
    console.log('✅ Test contact created successfully!')
    
    // Clean up test contact
    await prisma.contact.delete({
      where: { id: testContact.id }
    })
    console.log('🧹 Test contact cleaned up')
    
    console.log('🎉 Neon database migration successful!')
    console.log('Your upload functionality should now work on Vercel.')
    console.log('📧 Email tracking will persist across deployments!')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    console.log('\nTroubleshooting:')
    console.log('1. Check your DATABASE_URL and DIRECT_URL environment variables')
    console.log('2. Ensure Neon database is set up correctly')
    console.log('3. Run: npx prisma db push')
    console.log('4. Verify connection string format: postgresql://...?sslmode=require')
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

migrate()
