import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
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

    // Read resume.pdf from public folder
    const resumePath = path.join(process.cwd(), "public", "resume.pdf")
    const resumeBuffer = fs.readFileSync(resumePath)

    // Email options
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      html: body.replace(/\n/g, "<br>"), // Convert line breaks to HTML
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
