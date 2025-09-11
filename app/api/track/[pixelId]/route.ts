import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"

// 1x1 transparent PNG pixel data
const TRANSPARENT_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ pixelId: string }> }
) {
  try {
    const { pixelId } = await params
    const userAgent = request.headers.get("user-agent") || "Unknown"
    const forwarded = request.headers.get("x-forwarded-for")
    const ip = forwarded ? forwarded.split(",")[0] : 
               request.headers.get("x-real-ip") || 
               "Unknown"

    // Decode URL-encoded pixel ID
    const decodedPixelId = decodeURIComponent(pixelId)
    console.log(`📧 Tracking pixel accessed: ${pixelId}`)
    console.log(`📧 Decoded pixel ID: ${decodedPixelId}`)

    // Find contact by tracking pixel ID (try multiple formats)
    let contact = await prisma.contact.findUnique({
      where: { trackingPixelId: pixelId }
    })
    
    if (!contact) {
      contact = await prisma.contact.findUnique({
        where: { trackingPixelId: decodedPixelId }
      })
    }
    
    // Try to find by partial match if still not found
    if (!contact) {
      console.log(`🔍 Trying partial match for: ${pixelId}`)
      const allContacts = await prisma.contact.findMany({
        where: { trackingPixelId: { not: null } }
      })
      
      console.log(`🔍 Available tracking pixels:`, allContacts.map(c => c.trackingPixelId))
      
      // Try to find a contact where the pixel ID contains the requested ID or vice versa
      contact = allContacts.find(c => 
        c.trackingPixelId?.includes(pixelId) || 
        pixelId.includes(c.trackingPixelId || '') ||
        c.trackingPixelId?.includes(decodedPixelId) ||
        decodedPixelId.includes(c.trackingPixelId || '')
      ) || null
      
      // Special handling for truncated IDs with = character
      if (!contact && pixelId.includes('=')) {
        console.log(`🔍 Detected truncated ID with = character: ${pixelId}`)
        const truncatedPart = pixelId.split('=')[0]
        console.log(`🔍 Looking for IDs starting with: ${truncatedPart}`)
        
        contact = allContacts.find(c => 
          c.trackingPixelId?.startsWith(truncatedPart)
        ) || null
        
        if (contact) {
          console.log(`🔍 Found contact by truncated match: ${contact.name}`)
          console.log(`🔍 Full ID: ${contact.trackingPixelId}`)
        }
      }
      
      if (contact) {
        console.log(`🔍 Found contact by partial match: ${contact.name}`)
      }
    }

    console.log(`🔍 Contact lookup result:`, contact ? `${contact.name} (${contact.email})` : 'Not found')

    if (!contact) {
      console.log(`❌ Contact not found for pixel: ${pixelId}`)
      // Return pixel even if contact not found (to avoid broken images)
      return new NextResponse(TRANSPARENT_PIXEL, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      })
    }

    // Update tracking data with proper error handling
    const now = new Date()
    const isFirstOpen = !contact.emailOpened

    try {
      console.log(`🔄 Updating tracking for ${contact.name}...`)
      console.log(`   Current openCount: ${contact.openCount}`)
      console.log(`   Is first open: ${isFirstOpen}`)
      
      const updateResult = await prisma.contact.update({
        where: { id: contact.id },
        data: {
          emailOpened: true,
          openedAt: isFirstOpen ? now : contact.openedAt,
          openCount: { increment: 1 },
          lastOpenedAt: now,
          userAgent: userAgent,
          ipAddress: ip,
          status: contact.status === "Sent" ? "Opened" : contact.status,
        },
      })

      console.log(`✅ Email opened: ${contact.name} (${contact.email}) - Open #${updateResult.openCount}`)
      console.log(`   Updated data:`, {
        emailOpened: updateResult.emailOpened,
        openCount: updateResult.openCount,
        lastOpenedAt: updateResult.lastOpenedAt
      })

      // Schedule Follow-up 1 after delay (default 24h; overridable via FOLLOWUP_TEST_MINUTES for testing)
      if (isFirstOpen) {
        console.log(`🔄 Scheduling follow-up for ${contact.name} (first open)`)
        const s = await prisma.settings.findUnique({ where: { id: "default" } })
        const minutes = ((s as unknown as { followUp1Minutes?: number })?.followUp1Minutes ?? 1440)
        const delayMs = minutes * 60 * 1000
        const base = new Date(Date.now() + delayMs)
        console.log(`🔄 Setting nextFollowUpAt to: ${base.toISOString()} (delay: ${delayMs}ms)`)
        try {
          await prisma.contact.update({ where: { id: contact.id }, data: ({ nextFollowUpAt: base } as unknown as Prisma.ContactUpdateInput) })
          console.log(`✅ Successfully scheduled follow-up for ${contact.name}`)
        } catch (err) {
          console.error(`❌ Failed to schedule follow-up for ${contact.name}:`, err)
        }
      }
    } catch (updateError) {
      console.error(`❌ Failed to update tracking for ${contact.name}:`, updateError)
      console.error(`   Error details:`, updateError)
      // Still return pixel to avoid broken images
    }

    // Return 1x1 transparent PNG
    return new NextResponse(TRANSPARENT_PIXEL, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    })
  } catch (error) {
    console.error("❌ Tracking pixel error:", error)
    
    // Return pixel even on error to avoid broken images
    return new NextResponse(TRANSPARENT_PIXEL, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    })
  }
}
