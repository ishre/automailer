import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createTrackingPixel } from "@/lib/tracking"
import nodemailer, { type SentMessageInfo, type SendMailOptions } from "nodemailer"
import path from "path"
import fs from "fs"

export async function POST(request: NextRequest) {
  try {
    const { contactId, to, subject, body } = await request.json()

    if (!contactId || !to || !subject || !body) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 }
      )
    }

    // Create transporter (using Gmail with App Password)
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER, // Your Gmail address
        pass: process.env.EMAIL_APP_PASSWORD, // Your Gmail App Password
      },
    })

    // Create tracking pixel
    const trackingPixelUrl = await createTrackingPixel(contactId)
    
    // Read resume.pdf from public folder
    const resumePath = path.join(process.cwd(), "public", "resume.pdf")
    const resumeBuffer = fs.readFileSync(resumePath)

    // Convert body to HTML and add tracking pixel
    const htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${subject}</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          ${body.replace(/\n/g, "<br>")}
        </div>
        <!-- Tracking pixel -->
        <img src="${trackingPixelUrl}" width="1" height="1" 
             style="display:none;border:none;outline:none;" 
             alt="" />
      </body>
      </html>
    `

    // Email options
    // Load settings for display name and signature
    const settings = await prisma.settings.findUnique({ where: { id: "default" } })
    const fromAddress = settings?.emailDisplayName && process.env.EMAIL_USER
      ? `${settings.emailDisplayName} <${process.env.EMAIL_USER}>`
      : process.env.EMAIL_USER
    const signature = settings?.emailSignature ? `\n\n${settings.emailSignature}` : ''

    const mailOptions: SendMailOptions = {
      from: fromAddress || undefined,
      to: to,
      subject: subject,
      html: htmlBody,
      text: body + signature, // Plain text fallback with signature
      attachments: [
        {
          filename: "resume.pdf",
          content: resumeBuffer,
          contentType: "application/pdf",
        },
      ],
    }

    // Send email
    const info: SentMessageInfo = await transporter.sendMail(mailOptions)

    // Update contact status to "Sent" and record original sent time.
    // Schedule follow-up 1 using settings
    const now = new Date()
    
    // Use existing settings for follow-up timing
    const followUp1Minutes = settings?.followUp1Minutes ?? 1440 // Default to 24 hours
    const followUp1At = new Date(now.getTime() + followUp1Minutes * 60 * 1000)
    
    await prisma.contact.update({
      where: { id: contactId },
      data: { 
        status: "Sent",
        originalSentAt: now,
        lastEmailSentAt: now,
        followUpStage: 0, // Reset to initial stage
        nextFollowUpAt: followUp1At,
        originalEmailSubject: subject, // Store original subject for follow-ups
        lastEmailMessageId: typeof info.messageId === 'string' ? info.messageId : null
      },
    })

    // Create email log entry for initial email
    await prisma.emailLog.create({
      data: {
        contactId,
        type: "Initial",
        sentAt: now,
      },
    })


    return NextResponse.json({
      message: "Email sent successfully",
      contactId,
    })
  } catch (error) {
    console.error("Send email error:", error)
    return NextResponse.json(
      { message: "Failed to send email" },
      { status: 500 }
    )
  }
}
