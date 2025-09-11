/**
 * Check the status of a specific contact
 * Run with: node scripts/check-contact-status.js
 */

const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkContactStatus() {
  try {
    console.log('🔍 Checking contact status...')
    
    const contacts = await prisma.contact.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    })
    
    console.log('📋 Recent contacts:')
    contacts.forEach(contact => {
      console.log(`  - ${contact.name} (${contact.email}): ${contact.status}`)
    })
    
  } catch (error) {
    console.error('❌ Error checking contacts:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkContactStatus()

