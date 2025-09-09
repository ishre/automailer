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

    if (!contactId) {
      return new NextResponse(transparentPng, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      })
    }

    // Update contact status to "Opened" (idempotent - only update if not already opened)
    await prisma.contact.updateMany({
      where: {
        id: contactId,
        status: {
          not: "Opened", // Only update if status is not already "Opened"
        },
      },
      data: {
        status: "Opened",
      },
    })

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
    console.error("Tracking pixel error:", error)
    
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
