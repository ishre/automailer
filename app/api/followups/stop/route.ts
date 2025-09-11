import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { contactId } = await request.json()
    if (!contactId) return NextResponse.json({ message: "contactId required" }, { status: 400 })
    await prisma.contact.update({
      where: { id: contactId },
      data: { stopFollowUpsManually: true, nextFollowUpAt: null },
    })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Failed to stop follow-ups" }, { status: 500 })
  }
}


