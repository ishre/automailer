import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    console.log("🧪 Test tracking API called")
    
    // Get a contact ID from the query params
    const url = new URL(request.url)
    const contactId = url.searchParams.get('contactId')
    
    console.log(`🔍 Contact ID from query: ${contactId}`)
    
    if (!contactId) {
      return NextResponse.json({ error: "No contact ID provided" }, { status: 400 })
    }
    
    // Check if contact exists
    const existingContact = await prisma.contact.findUnique({
      where: { id: contactId },
      select: { id: true, name: true, email: true, status: true }
    })
    
    if (!existingContact) {
      console.log(`❌ Contact with ID ${contactId} not found`)
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }
    
    console.log(`📧 Contact found: ${existingContact.name} - Current status: ${existingContact.status}`)
    
    // Update contact status to "Opened"
    if (existingContact.status !== "Opened") {
      const updateResult = await prisma.contact.update({
        where: { id: contactId },
        data: { status: "Opened" },
      })
      
      console.log(`✅ Contact updated:`, updateResult)
      return NextResponse.json({ 
        success: true, 
        message: `Contact ${existingContact.name} status updated to "Opened"`,
        contact: updateResult
      })
    } else {
      console.log(`ℹ️ Contact ${existingContact.name} was already opened`)
      return NextResponse.json({ 
        success: true, 
        message: `Contact ${existingContact.name} was already opened`,
        contact: existingContact
      })
    }
    
  } catch (error) {
    console.error("❌ Test tracking error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

