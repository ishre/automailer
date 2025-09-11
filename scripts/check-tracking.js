// Check tracking data in database
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkTracking() {
  try {
    console.log('🔍 Checking tracking data in database...\n');
    
    const contacts = await prisma.contact.findMany({
      where: { trackingPixelId: { not: null } },
      select: { 
        name: true, 
        email: true,
        emailOpened: true, 
        openCount: true, 
        lastOpenedAt: true, 
        trackingPixelId: true,
        status: true
      }
    });
    
    console.log(`Found ${contacts.length} contacts with tracking pixels:\n`);
    
    contacts.forEach((contact, index) => {
      console.log(`${index + 1}. ${contact.name} (${contact.email})`);
      console.log(`   Status: ${contact.status}`);
      console.log(`   Email Opened: ${contact.emailOpened}`);
      console.log(`   Open Count: ${contact.openCount}`);
      console.log(`   Last Opened: ${contact.lastOpenedAt || 'Never'}`);
      console.log(`   Tracking Pixel: ${contact.trackingPixelId}`);
      console.log('');
    });
    
    // Summary
    const openedCount = contacts.filter(c => c.emailOpened).length;
    const totalOpens = contacts.reduce((sum, c) => sum + c.openCount, 0);
    
    console.log('📊 Summary:');
    console.log(`   Total contacts with tracking: ${contacts.length}`);
    console.log(`   Contacts that opened emails: ${openedCount}`);
    console.log(`   Total opens: ${totalOpens}`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkTracking();
