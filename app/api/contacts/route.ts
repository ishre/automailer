import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { NextRequest } from "next/server"

export async function GET() {
  try {
    const contacts = await prisma.contact.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        role: true,
        status: true,
        emailOpened: true,
        openedAt: true,
        openCount: true,
        lastOpenedAt: true,
        createdAt: true,
        updatedAt: true,
        draftSubject: true,
        draftBody: true,
        draftStatus: true,
        draftGeneratedAt: true,
        draftError: true,
        // follow-up fields
        followUpStage: true,
        originalEmailSubject: true,
        followUp1SentAt: true,
        followUp2SentAt: true,
        nextFollowUpAt: true,
        followUpsCompleted: true,
        stopFollowUpsManually: true,
      }
    })

    console.log("📋 Contacts API called - returning", contacts.length, "contacts")
    contacts.forEach(contact => {
      console.log(`  - ${contact.name}: ${contact.status}`)
    })

    return NextResponse.json(contacts)
  } catch (error) {
    console.error("Failed to fetch contacts:", error)
    return NextResponse.json(
      { message: "Failed to fetch contacts" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { ids } = await request.json()
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: "No ids provided" }, { status: 400 })
    }
    await prisma.contact.deleteMany({ where: { id: { in: ids } } })
    return NextResponse.json({ deleted: ids.length })
  } catch (error) {
    console.error("Failed to delete contacts:", error)
    return NextResponse.json(
      { message: "Failed to delete contacts" },
      { status: 500 }
    )
  }
}
