// Test script to directly test database update
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function testDbUpdate() {
  try {
    console.log('🧪 Testing direct database update...\n');
    
    // 1. Get a contact with tracking pixel
    const contacts = await prisma.contact.findMany({
      where: { trackingPixelId: { not: null } },
      take: 1
    })
    
    if (contacts.length === 0) {
      console.log('❌ No contacts with tracking pixels found');
      return;
    }
    
    const contact = contacts[0];
    console.log(`📧 Testing with contact: ${contact.name} (${contact.email})`);
    console.log(`   Current tracking data:`, {
      emailOpened: contact.emailOpened,
      openCount: contact.openCount,
      lastOpenedAt: contact.lastOpenedAt
    });
    
    // 2. Test direct database update
    console.log('\n🔄 Testing direct database update...');
    const now = new Date();
    
    const updateResult = await prisma.contact.update({
      where: { id: contact.id },
      data: {
        emailOpened: true,
        openedAt: contact.emailOpened ? contact.openedAt : now,
        openCount: { increment: 1 },
        lastOpenedAt: now,
        userAgent: 'Test User Agent',
        ipAddress: '127.0.0.1',
        status: contact.status === "Sent" ? "Opened" : contact.status,
      },
    });
    
    console.log('✅ Database update successful!');
    console.log('   Updated data:', {
      emailOpened: updateResult.emailOpened,
      openCount: updateResult.openCount,
      lastOpenedAt: updateResult.lastOpenedAt,
      userAgent: updateResult.userAgent,
      ipAddress: updateResult.ipAddress,
      status: updateResult.status
    });
    
    // 3. Verify the update
    console.log('\n🔍 Verifying update...');
    const verifyContact = await prisma.contact.findUnique({
      where: { id: contact.id }
    });
    
    console.log('   Verification result:', {
      emailOpened: verifyContact.emailOpened,
      openCount: verifyContact.openCount,
      lastOpenedAt: verifyContact.lastOpenedAt
    });
    
    if (verifyContact.emailOpened && verifyContact.openCount > contact.openCount) {
      console.log('✅ Database update working correctly!');
    } else {
      console.log('❌ Database update failed');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testDbUpdate();
