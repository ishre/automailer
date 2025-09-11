#!/usr/bin/env node

/**
 * Test script for the follow-up system
 * This script tests the complete follow-up flow
 */

// Using built-in fetch (Node.js 18+)

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
const CRON_SECRET = process.env.CRON_SECRET || 'your-secret-key'

async function testFollowUpSystem() {
  console.log('🧪 Testing Follow-up System')
  console.log('============================')
  
  try {
    // Test 1: Check follow-up service status
    console.log('\n1. Testing follow-up service status...')
    const statusResponse = await fetch(`${BASE_URL}/api/followups`)
    const statusData = await statusResponse.json()
    
    if (statusResponse.ok) {
      console.log('✅ Follow-up service is running')
      console.log(`   - Total contacts: ${statusData.stats.totalContacts}`)
      console.log(`   - Pending follow-ups: ${statusData.stats.pendingFollowUps}`)
      console.log(`   - Completed follow-ups: ${statusData.stats.completedFollowUps}`)
      if (statusData.stats.nextFollowUpAt) {
        console.log(`   - Next follow-up at: ${new Date(statusData.stats.nextFollowUpAt).toLocaleString()}`)
      }
    } else {
      console.log('❌ Follow-up service is not responding')
      return
    }

    // Test 2: Test manual follow-up processing
    console.log('\n2. Testing manual follow-up processing...')
    const processResponse = await fetch(`${BASE_URL}/api/followups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchSize: 5 })
    })
    const processData = await processResponse.json()
    
    if (processResponse.ok) {
      console.log('✅ Manual processing completed')
      console.log(`   - Processed: ${processData.stats.processed}`)
      console.log(`   - Sent: ${processData.stats.sent}`)
      console.log(`   - Errors: ${processData.stats.errors}`)
      
      if (processData.results.length > 0) {
        console.log('   - Results:')
        processData.results.forEach(result => {
          console.log(`     * ${result.contactName}: ${result.sent ? 'Sent' : 'Failed'} (Stage ${result.stage})`)
          if (result.error) {
            console.log(`       Error: ${result.error}`)
          }
        })
      }
    } else {
      console.log('❌ Manual processing failed:', processData.error)
    }

    // Test 3: Test cron endpoint
    console.log('\n3. Testing cron endpoint...')
    const cronResponse = await fetch(`${BASE_URL}/api/cron/followups`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${CRON_SECRET}`,
        'Content-Type': 'application/json' 
      }
    })
    const cronData = await cronResponse.json()
    
    if (cronResponse.ok) {
      console.log('✅ Cron endpoint is working')
      console.log(`   - Processed: ${cronData.stats.processed}`)
      console.log(`   - Sent: ${cronData.stats.sent}`)
      console.log(`   - Errors: ${cronData.stats.errors}`)
    } else {
      console.log('❌ Cron endpoint failed:', cronData.error)
    }

    // Test 4: Check for eligible contacts
    console.log('\n4. Checking eligible contacts...')
    const eligibleResponse = await fetch(`${BASE_URL}/api/followups`)
    const eligibleData = await eligibleResponse.json()
    
    if (eligibleData.eligibleContacts && eligibleData.eligibleContacts.length > 0) {
      console.log(`✅ Found ${eligibleData.eligibleContacts.length} eligible contacts:`)
      eligibleData.eligibleContacts.forEach(contact => {
        console.log(`   - ${contact.name} (${contact.email})`)
        console.log(`     Status: ${contact.status}, Stage: ${contact.followUpStage}`)
        console.log(`     Last sent: ${contact.lastEmailSentAt ? new Date(contact.lastEmailSentAt).toLocaleString() : 'Never'}`)
        console.log(`     Next follow-up: ${contact.nextFollowUpAt ? new Date(contact.nextFollowUpAt).toLocaleString() : 'Not scheduled'}`)
      })
    } else {
      console.log('ℹ️  No eligible contacts found at this time')
    }

    console.log('\n🎉 Follow-up system test completed!')
    
  } catch (error) {
    console.error('❌ Test failed:', error.message)
  }
}

// Run the test
testFollowUpSystem()
