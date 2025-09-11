// Test script for new shorter tracking IDs
async function testNewTracking() {
  try {
    console.log('🧪 Testing new tracking system...\n');
    
    // 1. Get contacts
    console.log('1. Fetching contacts...');
    const contactsRes = await fetch('http://localhost:3000/api/contacts');
    const contacts = await contactsRes.json();
    console.log(`   Found ${contacts.length} contacts`);
    
    if (contacts.length === 0) {
      console.log('   ❌ No contacts found. Please add some contacts first.');
      return;
    }
    
    // 2. Send a new email to test new tracking system
    console.log('\n2. Sending new email with updated tracking...');
    const testContact = contacts[0];
    console.log(`   Sending email to: ${testContact.name} (${testContact.email})`);
    
    const emailRes = await fetch('http://localhost:3000/api/sendEmail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId: testContact.id,
        to: testContact.email,
        subject: 'Test Email with New Tracking System',
        body: 'This is a test email to verify the new tracking system with shorter IDs.\n\nBest regards,\nTest System'
      })
    });
    
    if (emailRes.ok) {
      console.log('   ✅ Email sent successfully');
      
      // 3. Check the new tracking pixel
      console.log('\n3. Checking new tracking pixel...');
      const updatedContactsRes = await fetch('http://localhost:3000/api/contacts');
      const updatedContacts = await updatedContactsRes.json();
      const updatedContact = updatedContacts.find(c => c.id === testContact.id);
      
      if (updatedContact.trackingPixelId) {
        console.log(`   ✅ New tracking pixel created: ${updatedContact.trackingPixelId}`);
        console.log(`   Tracking URL: http://localhost:3000/api/track/${updatedContact.trackingPixelId}`);
        
        // 4. Test the new tracking pixel
        console.log('\n4. Testing new tracking pixel...');
        const pixelRes = await fetch(`http://localhost:3000/api/track/${updatedContact.trackingPixelId}`);
        console.log(`   Pixel response: ${pixelRes.status} ${pixelRes.statusText}`);
        
        // 5. Check tracking data
        console.log('\n5. Checking tracking data...');
        const finalContactsRes = await fetch('http://localhost:3000/api/contacts');
        const finalContacts = await finalContactsRes.json();
        const finalContact = finalContacts.find(c => c.id === testContact.id);
        
        console.log(`   Email opened: ${finalContact.emailOpened}`);
        console.log(`   Open count: ${finalContact.openCount}`);
        console.log(`   Last opened: ${finalContact.lastOpenedAt}`);
        console.log(`   User agent: ${finalContact.userAgent?.substring(0, 50)}...`);
        console.log(`   IP address: ${finalContact.ipAddress}`);
        
        if (finalContact.emailOpened) {
          console.log('   ✅ New tracking system working perfectly!');
        } else {
          console.log('   ❌ New tracking system not working');
        }
      } else {
        console.log('   ❌ No new tracking pixel created');
      }
    } else {
      const error = await emailRes.text();
      console.log(`   ❌ Email send failed: ${error}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testNewTracking();
