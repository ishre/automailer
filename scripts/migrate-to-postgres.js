#!/usr/bin/env node

/**
 * Migration script to help set up Postgres database
 * Run this after setting up Vercel Postgres
 */

const { PrismaClient } = require('@prisma/client')

async function migrate() {
  const prisma = new PrismaClient()
  
  try {
    console.log('🔄 Testing database connection...')
    
    // Test connection
    await prisma.$connect()
    console.log('✅ Database connected successfully!')
    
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
    
    console.log('🎉 Database migration successful!')
    console.log('Your upload functionality should now work on Vercel.')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    console.log('\nTroubleshooting:')
    console.log('1. Check your DATABASE_URL environment variable')
    console.log('2. Ensure Vercel Postgres is set up correctly')
    console.log('3. Run: npx prisma db push')
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

migrate()
