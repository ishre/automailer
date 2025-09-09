import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

interface CSVRow {
  name: string
  email: string
  company?: string
  role?: string
}

export async function POST(request: NextRequest) {
  try {
    const contacts: CSVRow[] = await request.json()

    if (!Array.isArray(contacts) || contacts.length === 0) {
      return NextResponse.json(
        { message: "No contacts provided" },
        { status: 400 }
      )
    }

    // Validate required fields
    const validContacts = contacts.filter(
      (contact) => contact.name && contact.email
    )

    if (validContacts.length === 0) {
      return NextResponse.json(
        { message: "No valid contacts found" },
        { status: 400 }
      )
    }

    // Insert contacts into database
    const createdContacts = await prisma.contact.createMany({
      data: validContacts.map((contact) => ({
        name: contact.name,
        email: contact.email,
        company: contact.company || null,
        role: contact.role || null,
        status: "Not Sent",
      })),
    })

    return NextResponse.json({
      message: "Contacts uploaded successfully",
      count: createdContacts.count,
      total: validContacts.length,
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      { message: "Failed to upload contacts" },
      { status: 500 }
    )
  }
}
