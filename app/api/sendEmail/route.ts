import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createTrackingPixel } from "@/lib/tracking"
import nodemailer from "nodemailer"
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
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      html: htmlBody,
      text: body, // Plain text fallback
      attachments: [
        {
          filename: "resume.pdf",
          content: resumeBuffer,
          contentType: "application/pdf",
        },
      ],
    }

    // Send email
    await transporter.sendMail(mailOptions)

    // Update contact status to "Sent"
    await prisma.contact.update({
      where: { id: contactId },
      data: { status: "Sent" },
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
