import { prisma } from "@/lib/prisma"
import { aiService } from "@/lib/ai-service"
import nodemailer, { type SentMessageInfo, type SendMailOptions } from "nodemailer"
import { createTrackingPixel } from "@/lib/tracking"
// import { scheduleWithBusinessHours } from "@/lib/scheduling"
import type { Prisma } from "@prisma/client"

export interface FollowUpResult {
  contactId: string
  contactName: string
  stage: number
  sent: boolean
  error?: string
  messageId?: string
}

export interface FollowUpStats {
  processed: number
  sent: number
  errors: number
  skipped: number
}

/**
 * Core follow-up service with transaction safety and idempotency
 */
export class FollowUpService {
  private transporter: nodemailer.Transporter

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    })
  }

  /**
   * Get settings for follow-up configuration
   */
  private async getSettings() {
    const settings = await prisma.settings.findUnique({ where: { id: "default" } })
    return {
      enabled: settings?.followUpsEnabled ?? true,
      followUp1Minutes: settings?.followUp1Minutes ?? 1440, // 24 hours
      followUp2Minutes: settings?.followUp2Minutes ?? 4320, // 72 hours
      businessStartHour: settings?.businessStartHour ?? 9,
      businessEndHour: settings?.businessEndHour ?? 17,
      timezone: settings?.businessTimezone ?? "America/Los_Angeles",
      emailDisplayName: settings?.emailDisplayName,
      emailSignature: settings?.emailSignature,
    }
  }

  /**
   * Check if a contact is eligible for follow-up
   */
  private async isEligibleForFollowUp(contact: { status: string; replyDetectedAt: Date | null; followUpStage: number; followUpsCompleted: boolean; stopFollowUpsManually: boolean; lastEmailSentAt: Date | null; followUp1SentAt: Date | null; role: string | null }, stage: number): Promise<boolean> {
    // Skip if already replied
    if (contact.status === "Replied" || contact.replyDetectedAt) {
      return false
    }

    // Skip if follow-ups are manually stopped
    if (contact.stopFollowUpsManually) {
      return false
    }

    // Skip if follow-ups are completed
    if (contact.followUpsCompleted) {
      return false
    }

    // Check stage-specific eligibility
    if (stage === 1) {
      // FollowUp1: must be at stage 0 and have sent initial email
      return (
        contact.followUpStage === 0 &&
        (contact.status === "Sent" || contact.status === "Opened") &&
        contact.lastEmailSentAt !== null &&
        await this.isTimeForFollowUp(contact.lastEmailSentAt, 1)
      )
    } else if (stage === 2) {
      // FollowUp2: must be at stage 1 and have sent follow-up 1
      return (
        contact.followUpStage === 1 &&
        contact.followUp1SentAt !== null &&
        await this.isTimeForFollowUp(contact.followUp1SentAt, 2)
      )
    }

    return false
  }

  /**
   * Check if enough time has passed for follow-up
   */
  private async isTimeForFollowUp(lastSentAt: Date, stage: number): Promise<boolean> {
    const now = new Date()
    const timeDiff = now.getTime() - lastSentAt.getTime()
    
    const settings = await this.getSettings()
    
    if (stage === 1) {
      // Use settings for follow-up 1 timing
      return timeDiff >= settings.followUp1Minutes * 60 * 1000
    } else if (stage === 2) {
      // Use settings for follow-up 2 timing
      return timeDiff >= settings.followUp2Minutes * 60 * 1000
    }

    return false
  }

  /**
   * Get contacts eligible for follow-ups (with batching)
   */
  async getEligibleContacts(batchSize: number = 25): Promise<Array<{ id: string; name: string; email: string; company: string | null; originalEmailSubject: string | null; followUpStage: number; status: string; replyDetectedAt: Date | null; followUpsCompleted: boolean; stopFollowUpsManually: boolean; lastEmailSentAt: Date | null; followUp1SentAt: Date | null; followUp2SentAt: Date | null; nextFollowUpAt: Date | null; role: string | null }>> {
    const settings = await this.getSettings()
    
    if (!settings.enabled) {
      return []
    }

    const now = new Date()
    const followUp1Ago = new Date(now.getTime() - settings.followUp1Minutes * 60 * 1000)
    const followUp2Ago = new Date(now.getTime() - settings.followUp2Minutes * 60 * 1000)

    // Find contacts eligible for follow-up 1
    const followUp1Candidates = await prisma.contact.findMany({
      where: {
        status: { in: ["Sent", "Opened"] },
        followUpStage: 0,
        lastEmailSentAt: { lte: followUp1Ago },
        followUpsCompleted: false,
        stopFollowUpsManually: false,
        replyDetectedAt: null,
      },
      take: Math.floor(batchSize / 2),
      orderBy: { lastEmailSentAt: "asc" },
    })

    // Find contacts eligible for follow-up 2
    const followUp2Candidates = await prisma.contact.findMany({
      where: {
        followUpStage: 1,
        followUp1SentAt: { lte: followUp2Ago },
        followUpsCompleted: false,
        stopFollowUpsManually: false,
        replyDetectedAt: null,
      },
      take: Math.floor(batchSize / 2),
      orderBy: { followUp1SentAt: "asc" },
    })

    return [...followUp1Candidates, ...followUp2Candidates].slice(0, batchSize)
  }

  /**
   * Send follow-up email for a contact with full transaction safety
   */
  async sendFollowUp(contact: { id: string; name: string; email: string; company: string | null; originalEmailSubject: string | null; followUpStage: number; status: string; replyDetectedAt: Date | null; followUpsCompleted: boolean; stopFollowUpsManually: boolean; lastEmailSentAt: Date | null; followUp1SentAt: Date | null; role: string | null }): Promise<FollowUpResult> {
    const settings = await this.getSettings()
    
    // Determine which follow-up stage this is
    const stage = contact.followUpStage === 0 ? 1 : 2

    // Double-check eligibility inside transaction
    if (!(await this.isEligibleForFollowUp(contact, stage))) {
      return {
        contactId: contact.id,
        contactName: contact.name,
        stage,
        sent: false,
        error: "Not eligible for follow-up",
      }
    }

    try {
      // Generate follow-up content first (outside transaction to avoid timeout)
      const followUpContent = await aiService.generateFollowUpDraft(
        {
          id: contact.id,
          name: contact.name,
          email: contact.email,
          company: contact.company ?? undefined,
          role: contact.role ?? undefined,
        },
        stage
      )

      // Start transaction for atomicity
      const result = await prisma.$transaction(async (tx) => {
        // Re-check eligibility inside transaction (idempotency)
        const freshContact = await tx.contact.findUnique({
          where: { id: contact.id },
          select: {
            id: true,
            name: true,
            email: true,
            company: true,
            role: true,
            status: true,
            followUpStage: true,
            lastEmailSentAt: true,
            followUp1SentAt: true,
            followUpsCompleted: true,
            stopFollowUpsManually: true,
            replyDetectedAt: true,
          },
        })

        if (!freshContact || !(await this.isEligibleForFollowUp(freshContact, stage))) {
          throw new Error("Contact no longer eligible for follow-up")
        }

        // Create tracking pixel
        const trackingPixelUrl = await createTrackingPixel(freshContact.id)

        // Prepare email content
        const htmlBody = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>${followUpContent.subject}</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
              ${followUpContent.body.replace(/\n/g, "<br>")}
              ${settings.emailSignature ? `<br><br>${settings.emailSignature}` : ''}
            </div>
            <!-- Tracking pixel -->
            <img src="${trackingPixelUrl}" width="1" height="1" 
                 style="display:none;border:none;outline:none;" 
                 alt="" />
          </body>
          </html>
        `

        const mailOptions: SendMailOptions = {
          from: settings.emailDisplayName && process.env.EMAIL_USER
            ? `${settings.emailDisplayName} <${process.env.EMAIL_USER}>`
            : process.env.EMAIL_USER,
          to: freshContact.email,
          subject: followUpContent.subject,
          html: htmlBody,
          text: followUpContent.body + (settings.emailSignature ? `\n\n${settings.emailSignature}` : ''),
        }

        // Send email
        const info: SentMessageInfo = await this.transporter.sendMail(mailOptions)

        // Update contact and create email log
        const now = new Date()
        const updates: Prisma.ContactUpdateInput = {
          followUpStage: stage,
          lastEmailSentAt: now,
          lastEmailMessageId: typeof info.messageId === 'string' ? info.messageId : null,
        }

        if (stage === 1) {
          updates.followUp1SentAt = now
          // Schedule follow-up 2
          updates.nextFollowUpAt = new Date(now.getTime() + settings.followUp2Minutes * 60 * 1000)
        } else {
          updates.followUp2SentAt = now
          updates.followUpsCompleted = true
          updates.nextFollowUpAt = null
        }

        // Update contact
        await tx.contact.update({
          where: { id: freshContact.id },
          data: updates,
        })

        // Create email log entry
        await tx.emailLog.create({
          data: {
            contactId: freshContact.id,
            type: stage === 1 ? "FollowUp1" : "FollowUp2",
            sentAt: now,
          },
        })

        return {
          contactId: freshContact.id,
          contactName: freshContact.name,
          stage,
          sent: true,
          messageId: typeof info.messageId === 'string' ? info.messageId : undefined,
        }
      })

      return result
    } catch (error) {
      console.error(`Failed to send follow-up for contact ${contact.id}:`, error)
      
      // Log error to contact record
      await prisma.contact.update({
        where: { id: contact.id },
        data: {
          lastFollowUpError: error instanceof Error ? error.message : 'Unknown error',
        },
      })

      return {
        contactId: contact.id,
        contactName: contact.name,
        stage,
        sent: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Process a batch of follow-ups
   */
  async processBatch(batchSize: number = 25): Promise<{
    stats: FollowUpStats
    results: FollowUpResult[]
  }> {
    const contacts = await this.getEligibleContacts(batchSize)
    const results: FollowUpResult[] = []
    
    console.log(`🔄 Processing ${contacts.length} contacts for follow-ups`)

    for (const contact of contacts) {
      try {
        const result = await this.sendFollowUp(contact)
        results.push(result)
        
        if (result.sent) {
          console.log(`✅ Sent follow-up ${result.stage} to ${result.contactName}`)
        } else {
          console.log(`❌ Failed to send follow-up to ${result.contactName}: ${result.error}`)
        }
      } catch (error) {
        console.error(`Error processing contact ${contact.id}:`, error)
        results.push({
          contactId: contact.id,
          contactName: contact.name,
          stage: contact.followUpStage === 0 ? 1 : 2,
          sent: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    const stats: FollowUpStats = {
      processed: results.length,
      sent: results.filter(r => r.sent).length,
      errors: results.filter(r => !r.sent).length,
      skipped: 0, // We don't skip in this implementation
    }

    return { stats, results }
  }

  /**
   * Get follow-up statistics
   */
  async getStats(): Promise<{
    totalContacts: number
    pendingFollowUps: number
    completedFollowUps: number
    nextFollowUpAt: Date | null
  }> {
    const [totalContacts, pendingFollowUps, completedFollowUps, nextFollowUp] = await Promise.all([
      prisma.contact.count(),
      prisma.contact.count({
        where: {
          followUpsCompleted: false,
          stopFollowUpsManually: false,
          replyDetectedAt: null,
          nextFollowUpAt: { not: null },
        },
      }),
      prisma.contact.count({
        where: {
          followUpsCompleted: true,
        },
      }),
      prisma.contact.findFirst({
        where: {
          nextFollowUpAt: { not: null },
          followUpsCompleted: false,
          stopFollowUpsManually: false,
          replyDetectedAt: null,
        },
        orderBy: { nextFollowUpAt: "asc" },
        select: { nextFollowUpAt: true },
      }),
    ])

    return {
      totalContacts,
      pendingFollowUps,
      completedFollowUps,
      nextFollowUpAt: nextFollowUp?.nextFollowUpAt || null,
    }
  }
}

// Export singleton instance
export const followUpService = new FollowUpService()