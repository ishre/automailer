import { NextRequest, NextResponse } from "next/server"
import { followUpService } from "@/lib/followup-service"

export const dynamic = "force-dynamic"

/**
 * Cron job endpoint for processing follow-ups
 * Runs every 15 minutes to check for eligible contacts
 */
export async function POST(request: NextRequest) {
  try {
    // Verify this is a legitimate cron request (optional security check)
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log("🕐 Starting follow-up cron job...")
    
    // Process follow-ups in batches
    const batchSize = parseInt(process.env.FOLLOWUP_BATCH_SIZE || "25")
    const { stats, results } = await followUpService.processBatch(batchSize)
    
    console.log("📊 Follow-up cron job completed:", stats)
    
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
    console.error("❌ Follow-up cron job failed:", error)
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

/**
 * GET endpoint for manual testing and monitoring
 */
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
