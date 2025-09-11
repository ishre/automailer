import { NextRequest, NextResponse } from "next/server"
import { followUpService } from "@/lib/followup-service"

export const dynamic = "force-dynamic"

// Manual follow-up processing endpoint
export async function POST(request: NextRequest) {
  try {
    const { batchSize = 25 } = await request.json().catch(() => ({}))
    
    console.log("🔄 Manual follow-up processing started...")
    
    const { stats, results } = await followUpService.processBatch(batchSize)
    
    console.log("📊 Manual follow-up processing completed:", stats)
    
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      stats,
      results: results.map(r => ({
        contactId: r.contactId,
        contactName: r.contactName,
        stage: r.stage,
        sent: r.sent,
        error: r.error,
      })),
    })
  } catch (error) {
    console.error("❌ Manual follow-up processing failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}

// GET: list upcoming scheduled follow-ups
export async function GET() {
  try {
    const stats = await followUpService.getStats()
    const eligibleContacts = await followUpService.getEligibleContacts(10)
    
    return NextResponse.json({
      stats,
      eligibleContacts: eligibleContacts.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        status: c.status,
        followUpStage: c.followUpStage,
        lastEmailSentAt: c.lastEmailSentAt,
        followUp1SentAt: c.followUp1SentAt,
        nextFollowUpAt: c.nextFollowUpAt,
      })),
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Failed to get follow-up status:", error)
    return NextResponse.json(
      { error: "Failed to get follow-up status" },
      { status: 500 }
    )
  }
}