import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// 1x1 transparent PNG
const transparentPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: contactId } = await params

    console.log(`🔍 Tracking pixel accessed for contact ID: ${contactId}`)

    if (!contactId) {
      console.log("❌ No contact ID provided")
      return new NextResponse(transparentPng, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      })
    }

    // First, check if contact exists and get current status
    const existingContact = await prisma.contact.findUnique({
      where: { id: contactId },
      select: { id: true, name: true, email: true, status: true }
    })

    if (!existingContact) {
      console.log(`❌ Contact with ID ${contactId} not found`)
      return new NextResponse(transparentPng, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      })
    }

    console.log(`📧 Contact found: ${existingContact.name} (${existingContact.email}) - Current status: ${existingContact.status}`)

    // Update contact status to "Opened" (idempotent - only update if not already opened)
    if (existingContact.status !== "Opened") {
      const updateResult = await prisma.contact.update({
        where: {
          id: contactId,
        },
        data: {
          status: "Opened",
        },
      })

      console.log(`✅ Contact updated:`, updateResult)
      console.log(`🎉 Contact ${existingContact.name} status updated to "Opened"`)
    } else {
      console.log(`ℹ️ Contact ${existingContact.name} was already opened`)
    }

    // Return 1x1 transparent PNG
    return new NextResponse(transparentPng, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Access-Control-Allow-Origin": "*",
      },
    })
  } catch (error) {
    console.error("❌ Tracking pixel error:", error)
    
    // Still return the transparent PNG even if there's an error
    return new NextResponse(transparentPng, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    })
  }
}
