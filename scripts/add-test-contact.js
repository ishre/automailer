/**
 * Add a test contact to the database
 * Run with: node scripts/add-test-contact.js
 */

const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function addTestContact() {
  try {
    console.log('🧪 Adding test contact...')
    
    const contact = await prisma.contact.create({
      data: {
        name: 'Test User',
        email: 'test@example.com',
        company: 'Test Company',
        role: 'Developer',
        status: 'Sent' // Start with "Sent" status so we can test opening
      }
    })
    
    console.log('✅ Test contact created:', contact)
    console.log(`📧 Contact ID: ${contact.id}`)
    console.log(`📧 Contact Name: ${contact.name}`)
    console.log(`📧 Contact Status: ${contact.status}`)
    
    return contact
  } catch (error) {
    console.error('❌ Error creating test contact:', error)
  } finally {
    await prisma.$disconnect()
  }
}

addTestContact()

