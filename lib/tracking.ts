import { prisma } from "@/lib/prisma"
import { randomBytes } from "crypto"

/**
 * Generate a unique tracking pixel ID for a contact
 */
export function generateTrackingPixelId(contactId: string): string {
  const timestamp = Date.now().toString(36) // Base36 for shorter timestamp
  const random = randomBytes(8).toString("hex") // Shorter random
  const contactShort = contactId.slice(-8) // Last 8 chars of contact ID
  
  // Create a shorter, URL-safe ID: contactShort-timestamp-random
  const pixelId = `${contactShort}-${timestamp}-${random}`
  
  // Ensure complete URL safety by replacing ALL problematic characters
  return pixelId.replace(/[+/=?#&%]/g, (match) => {
    switch (match) {
      case '+': return 'p'
      case '/': return 's'
      case '=': return 'e'
      case '?': return 'q'
      case '#': return 'h'
      case '&': return 'a'
      case '%': return 'x'
      default: return match
    }
  })
}

/**
 * Create tracking pixel for a contact and return the tracking URL
 */
export async function createTrackingPixel(contactId: string): Promise<string> {
  const trackingPixelId = generateTrackingPixelId(contactId)
  
  console.log(`🔧 Creating tracking pixel for contact ${contactId}: ${trackingPixelId}`)
  
  await prisma.contact.update({
    where: { id: contactId },
    data: { 
      trackingPixelId,
      // Reset tracking data when creating new pixel
      emailOpened: false,
      openedAt: null,
      openCount: 0,
      lastOpenedAt: null,
      userAgent: null,
      ipAddress: null
    }
  })
  
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"
  const trackingUrl = `${baseUrl}/api/track/${trackingPixelId}`
  console.log(`🔗 Tracking URL: ${trackingUrl}`)
  
  return trackingUrl
}

/**
 * Get tracking statistics for a contact
 */
export async function getTrackingStats(contactId: string) {
  const contact = await prisma.contact.findUnique({
    where: { id: contactId },
    select: {
      emailOpened: true,
      openedAt: true,
      openCount: true,
      lastOpenedAt: true,
      userAgent: true,
      ipAddress: true,
    }
  })
  
  return contact
}

/**
 * Get overall tracking analytics
 */
export async function getTrackingAnalytics() {
  const stats = await prisma.contact.aggregate({
    _count: {
      id: true,
    },
    _sum: {
      openCount: true,
    },
  })
  
  const openedCount = await prisma.contact.count({
    where: { emailOpened: true }
  })
  
  const sentCount = await prisma.contact.count({
    where: { 
      OR: [
        { status: "Sent" },
        { status: "Opened" }
      ]
    }
  })
  
  return {
    totalContacts: stats._count.id,
    totalEmailsSent: sentCount,
    totalOpens: stats._sum.openCount || 0,
    uniqueOpens: openedCount,
    openRate: sentCount > 0 ? (openedCount / sentCount) * 100 : 0,
  }
}
