// Test script to verify tracking functionality
// Using built-in fetch (Node 18+)

async function testTracking() {
  try {
    console.log('🧪 Testing tracking functionality...\n');
    
    // 1. Get contacts
    console.log('1. Fetching contacts...');
    const contactsRes = await fetch('http://localhost:3000/api/contacts');
    const contacts = await contactsRes.json();
    console.log(`   Found ${contacts.length} contacts`);
    
    if (contacts.length === 0) {
      console.log('   ❌ No contacts found. Please add some contacts first.');
      return;
    }
    
    // 2. Check if any have tracking pixels
    const withTracking = contacts.filter(c => c.trackingPixelId);
    console.log(`   Contacts with tracking pixels: ${withTracking.length}`);
    
    // 3. Test sending an email (if no tracking pixels exist)
    if (withTracking.length === 0) {
      console.log('\n2. Testing email send with tracking...');
      const testContact = contacts[0];
      console.log(`   Sending email to: ${testContact.name} (${testContact.email})`);
      
      const emailRes = await fetch('http://localhost:3000/api/sendEmail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId: testContact.id,
          to: testContact.email,
          subject: 'Test Email with Tracking',
          body: 'This is a test email to verify tracking functionality.\n\nBest regards,\nTest System'
        })
      });
      
      if (emailRes.ok) {
        console.log('   ✅ Email sent successfully');
        
        // 4. Check if tracking pixel was created
        console.log('\n3. Checking for tracking pixel...');
        const updatedContactsRes = await fetch('http://localhost:3000/api/contacts');
        const updatedContacts = await updatedContactsRes.json();
        const updatedContact = updatedContacts.find(c => c.id === testContact.id);
        
        if (updatedContact.trackingPixelId) {
          console.log(`   ✅ Tracking pixel created: ${updatedContact.trackingPixelId}`);
          console.log(`   Tracking URL: http://localhost:3000/api/track/${updatedContact.trackingPixelId}.png`);
          
          // 5. Test the tracking pixel
          console.log('\n4. Testing tracking pixel...');
          const pixelRes = await fetch(`http://localhost:3000/api/track/${updatedContact.trackingPixelId}.png`);
          console.log(`   Pixel response: ${pixelRes.status} ${pixelRes.statusText}`);
          
          // 6. Check if tracking data was recorded
          console.log('\n5. Checking tracking data...');
          const finalContactsRes = await fetch('http://localhost:3000/api/contacts');
          const finalContacts = await finalContactsRes.json();
          const finalContact = finalContacts.find(c => c.id === testContact.id);
          
          console.log(`   Email opened: ${finalContact.emailOpened}`);
          console.log(`   Open count: ${finalContact.openCount}`);
          console.log(`   Last opened: ${finalContact.lastOpenedAt}`);
          
          if (finalContact.emailOpened) {
            console.log('   ✅ Tracking working correctly!');
          } else {
            console.log('   ❌ Tracking not working - email not marked as opened');
          }
        } else {
          console.log('   ❌ No tracking pixel created');
        }
      } else {
        const error = await emailRes.text();
        console.log(`   ❌ Email send failed: ${error}`);
      }
    } else {
      console.log('\n2. Found existing tracking pixels, testing them...');
      const testContact = withTracking[0];
      console.log(`   Testing tracking for: ${testContact.name}`);
      console.log(`   Tracking URL: http://localhost:3000/api/track/${testContact.trackingPixelId}.png`);
      
      // Test the tracking pixel
      const pixelRes = await fetch(`http://localhost:3000/api/track/${testContact.trackingPixelId}.png`);
      console.log(`   Pixel response: ${pixelRes.status} ${pixelRes.statusText}`);
      
      // Check tracking data
      const finalContactsRes = await fetch('http://localhost:3000/api/contacts');
      const finalContacts = await finalContactsRes.json();
      const finalContact = finalContacts.find(c => c.id === testContact.id);
      
      console.log(`   Email opened: ${finalContact.emailOpened}`);
      console.log(`   Open count: ${finalContact.openCount}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testTracking();
