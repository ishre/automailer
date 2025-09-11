/**
 * Test script for tracking pixel functionality
 * Run with: node scripts/test-tracking-pixel.js
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://aiautomailer.vercel.app';
const CONTACT_ID = process.env.CONTACT_ID || 'test-contact-id';

async function testTrackingPixel() {
  console.log('🧪 Testing tracking pixel functionality...\n');
  
  const trackingPixelUrl = `${BASE_URL}/api/open/${CONTACT_ID}.png`;
  console.log(`📡 Testing URL: ${trackingPixelUrl}`);
  
  try {
    const response = await fetch(trackingPixelUrl);
    
    console.log(`✅ Status: ${response.status}`);
    console.log(`📄 Content-Type: ${response.headers.get('content-type')}`);
    console.log(`📏 Content-Length: ${response.headers.get('content-length')} bytes`);
    
    if (response.status === 200) {
      console.log('🎉 Tracking pixel is working correctly!');
      console.log('📧 When this URL is loaded in an email, it will:');
      console.log('   - Update contact status to "Opened"');
      console.log('   - Return a 1x1 transparent PNG');
      console.log('   - Trigger dashboard notifications');
    } else {
      console.log('❌ Tracking pixel returned an error status');
    }
    
  } catch (error) {
    console.error('❌ Error testing tracking pixel:', error.message);
    console.log('\n💡 Make sure your Next.js app is running on the specified URL');
  }
}

// Run the test
testTrackingPixel();
