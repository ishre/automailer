import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getBulkFollowUpTemplate } from "@/lib/followup-templates"
import { createTrackingPixel } from "@/lib/tracking"
import nodemailer, { type SendMailOptions } from "nodemailer"

export const dynamic = "force-dynamic"

/**
 * Send bulk follow-up emails
 */
export async function POST(request: NextRequest) {
  try {
    const { contactIds, stage } = await request.json()

    if (!contactIds || !Array.isArray(contactIds) || contactIds.length === 0) {
      return NextResponse.json(
        { message: "Missing or invalid contactIds array" },
        { status: 400 }
      )
    }

    if (!stage || (stage !== 1 && stage !== 2)) {
      return NextResponse.json(
        { message: "Missing or invalid stage (must be 1 or 2)" },
        { status: 400 }
      )
    }

    // Get contacts
    const contacts = await prisma.contact.findMany({
      where: {
        id: { in: contactIds },
        followUpsCompleted: false,
        stopFollowUpsManually: false,
        replyDetectedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        originalEmailSubject: true,
        followUpStage: true,
      },
    })

    if (contacts.length === 0) {
      return NextResponse.json(
        { message: "No eligible contacts found" },
        { status: 400 }
      )
    }

    // Filter contacts by stage eligibility
    const eligibleContacts = contacts.filter(contact => {
      if (stage === 1) return contact.followUpStage === 0
      if (stage === 2) return contact.followUpStage === 1
      return false
    })

    if (eligibleContacts.length === 0) {
      return NextResponse.json(
        { message: `No contacts eligible for follow-up ${stage}` },
        { status: 400 }
      )
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    })

    // Get settings
    const settings = await prisma.settings.findUnique({ where: { id: "default" } })
    const fromAddress = settings?.emailDisplayName && process.env.EMAIL_USER
      ? `${settings.emailDisplayName} <${process.env.EMAIL_USER}>`
      : process.env.EMAIL_USER

    const results = []
    const errors = []

    // Process each contact
    for (const contact of eligibleContacts) {
      try {
        // Generate follow-up template
        const template = getBulkFollowUpTemplate(
          contact.originalEmailSubject || "Job Application",
          contact.name,
          contact.company || undefined,
          stage
        )

        // Create tracking pixel
        const trackingPixelUrl = await createTrackingPixel(contact.id)

        // Prepare email content
        const htmlBody = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>${template.subject}</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
              ${template.body.replace(/\n/g, "<br>")}
            </div>
            <!-- Tracking pixel -->
            <img src="${trackingPixelUrl}" width="1" height="1" 
                 style="display:none;border:none;outline:none;" 
                 alt="" />
          </body>
          </html>
        `

        const mailOptions: SendMailOptions = {
          from: fromAddress,
          to: contact.email,
          subject: template.subject,
          html: htmlBody,
          text: template.body,
        }

        // Send email
        const info = await transporter.sendMail(mailOptions)

        // Update contact in transaction
        await prisma.$transaction(async (tx) => {
          const now = new Date()
          const updates: {
            followUpStage: number
            lastEmailSentAt: Date
            lastEmailMessageId: string | null
            followUp1SentAt?: Date
            followUp2SentAt?: Date
            followUpsCompleted?: boolean
            nextFollowUpAt?: Date | null
          } = {
            followUpStage: stage,
            lastEmailSentAt: now,
            lastEmailMessageId: typeof info.messageId === 'string' ? info.messageId : null,
          }

          if (stage === 1) {
            updates.followUp1SentAt = now
            // Schedule follow-up 2
            const followUp2Minutes = settings?.followUp2Minutes ?? 4320 // 72 hours
            updates.nextFollowUpAt = new Date(now.getTime() + followUp2Minutes * 60 * 1000)
          } else {
            updates.followUp2SentAt = now
            updates.followUpsCompleted = true
            updates.nextFollowUpAt = null
          }

          // Update contact
          await tx.contact.update({
            where: { id: contact.id },
            data: updates,
          })

          // Create email log entry
          await tx.emailLog.create({
            data: {
              contactId: contact.id,
              type: stage === 1 ? "FollowUp1" : "FollowUp2",
              sentAt: now,
            },
          })
        })

        results.push({
          contactId: contact.id,
          contactName: contact.name,
          stage,
          sent: true,
          messageId: typeof info.messageId === 'string' ? info.messageId : undefined,
        })

        // Small delay between emails to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100))

      } catch (error) {
        console.error(`Failed to send follow-up to ${contact.name}:`, error)
        errors.push({
          contactId: contact.id,
          contactName: contact.name,
          stage,
          sent: false,
          error: error instanceof Error ? error.message : "Unknown error",
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Bulk follow-up ${stage} completed`,
      stats: {
        total: eligibleContacts.length,
        sent: results.length,
        errors: errors.length,
      },
      results,
      errors,
    })

  } catch (error) {
    console.error("Failed to send bulk follow-ups:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    )
  }
}
