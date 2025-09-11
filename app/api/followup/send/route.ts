import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getFollowUp1Template, getFollowUp2Template } from "@/lib/followup-templates"
import { createTrackingPixel } from "@/lib/tracking"
import nodemailer, { type SendMailOptions } from "nodemailer"

export const dynamic = "force-dynamic"

/**
 * Send individual follow-up email
 */
export async function POST(request: NextRequest) {
  try {
    const { contactId, stage } = await request.json()

    if (!contactId || !stage) {
      return NextResponse.json(
        { message: "Missing required fields: contactId and stage" },
        { status: 400 }
      )
    }

    // Get contact details
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        originalEmailSubject: true,
        followUpStage: true,
        followUpsCompleted: true,
        stopFollowUpsManually: true,
        replyDetectedAt: true,
      },
    })

    if (!contact) {
      return NextResponse.json(
        { message: "Contact not found" },
        { status: 404 }
      )
    }

    // Check if contact is eligible for follow-up
    if (contact.followUpsCompleted || contact.stopFollowUpsManually || contact.replyDetectedAt) {
      return NextResponse.json(
        { message: "Contact is not eligible for follow-up" },
        { status: 400 }
      )
    }

    // Check stage eligibility
    if (stage === 1 && contact.followUpStage !== 0) {
      return NextResponse.json(
        { message: "Contact is not eligible for follow-up 1" },
        { status: 400 }
      )
    }

    if (stage === 2 && contact.followUpStage !== 1) {
      return NextResponse.json(
        { message: "Contact is not eligible for follow-up 2" },
        { status: 400 }
      )
    }

    // Generate follow-up template
    const template = stage === 1 
      ? getFollowUp1Template(contact.originalEmailSubject || "Job Application", contact.name, contact.company || undefined)
      : getFollowUp2Template(contact.originalEmailSubject || "Job Application", contact.name, contact.company || undefined)

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    })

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

    // Get settings for display name
    const settings = await prisma.settings.findUnique({ where: { id: "default" } })
    const fromAddress = settings?.emailDisplayName && process.env.EMAIL_USER
      ? `${settings.emailDisplayName} <${process.env.EMAIL_USER}>`
      : process.env.EMAIL_USER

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
    const result = await prisma.$transaction(async (tx) => {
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

      return {
        contactId: contact.id,
        contactName: contact.name,
        stage,
        sent: true,
        messageId: typeof info.messageId === 'string' ? info.messageId : undefined,
      }
    })

    return NextResponse.json({
      success: true,
      message: `Follow-up ${stage} sent successfully to ${contact.name}`,
      result,
    })

  } catch (error) {
    console.error("Failed to send follow-up:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    )
  }
}
