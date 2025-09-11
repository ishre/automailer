import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { aiService, ContactData } from '@/lib/ai-service'

export async function POST(request: NextRequest) {
  try {
    const { contactId, bulkContactIds } = await request.json()

    if (bulkContactIds && Array.isArray(bulkContactIds)) {
      // Handle bulk generation
      return await handleBulkGeneration(bulkContactIds)
    } else if (contactId) {
      // Handle single contact generation
      return await handleSingleGeneration(contactId)
    } else {
      return NextResponse.json(
        { error: 'Either contactId or bulkContactIds is required' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Error in generate-draft API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleSingleGeneration(contactId: string) {
  try {
    // Get contact data
    const contact = await prisma.contact.findUnique({
      where: { id: contactId }
    })

    if (!contact) {
      return NextResponse.json(
        { error: 'Contact not found' },
        { status: 404 }
      )
    }

    // Update status to generating
    await prisma.contact.update({
      where: { id: contactId },
      data: { 
        draftStatus: 'Generating',
        draftError: null
      }
    })

    // Generate draft
    const contactData: ContactData = {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      company: contact.company || undefined,
      role: contact.role || undefined
    }

    const draft = await aiService.generateEmailDraft(contactData)

    // Save draft to database
    await prisma.contact.update({
      where: { id: contactId },
      data: {
        draftSubject: draft.subject,
        draftBody: draft.body,
        draftStatus: 'Generated',
        draftGeneratedAt: new Date(),
        draftError: null
      }
    })

    return NextResponse.json({
      success: true,
      draft: {
        subject: draft.subject,
        body: draft.body
      }
    })

  } catch (error) {
    console.error('Error generating single draft:', error)
    
    // Update status to failed
    await prisma.contact.update({
      where: { id: contactId },
      data: {
        draftStatus: 'Failed',
        draftError: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return NextResponse.json(
      { 
        error: 'Failed to generate draft',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

async function handleBulkGeneration(contactIds: string[]) {
  try {
    // Get all contacts
    const contacts = await prisma.contact.findMany({
      where: { id: { in: contactIds } }
    })

    if (contacts.length === 0) {
      return NextResponse.json(
        { error: 'No contacts found' },
        { status: 404 }
      )
    }

    // Update all contacts to generating status
    await prisma.contact.updateMany({
      where: { id: { in: contactIds } },
      data: { 
        draftStatus: 'Generating',
        draftError: null
      }
    })

    // Prepare contact data for AI service
    const contactData: ContactData[] = contacts.map(contact => ({
      id: contact.id,
      name: contact.name,
      email: contact.email,
      company: contact.company || undefined,
      role: contact.role || undefined
    }))

    // Generate drafts in bulk
    const results = await aiService.generateBulkDrafts(contactData)

    // Update database with results
    const updatePromises = Object.entries(results).map(async ([contactId, result]) => {
      if (result instanceof Error) {
        return prisma.contact.update({
          where: { id: contactId },
          data: {
            draftStatus: 'Failed',
            draftError: result.message
          }
        })
      } else {
        return prisma.contact.update({
          where: { id: contactId },
          data: {
            draftSubject: result.subject,
            draftBody: result.body,
            draftStatus: 'Generated',
            draftGeneratedAt: new Date(),
            draftError: null
          }
        })
      }
    })

    await Promise.all(updatePromises)

    // Count successful and failed generations
    const successful = Object.values(results).filter(result => !(result instanceof Error)).length
    const failed = Object.values(results).filter(result => result instanceof Error).length

    return NextResponse.json({
      success: true,
      message: `Generated ${successful} drafts successfully, ${failed} failed`,
      results: Object.fromEntries(
        Object.entries(results).map(([contactId, result]) => [
          contactId,
          result instanceof Error 
            ? { error: result.message }
            : { subject: result.subject, body: result.body }
        ])
      )
    })

  } catch (error) {
    console.error('Error in bulk generation:', error)
    
    // Update all contacts to failed status
    await prisma.contact.updateMany({
      where: { id: { in: contactIds } },
      data: {
        draftStatus: 'Failed',
        draftError: error instanceof Error ? error.message : 'Unknown error'
      }
    })

    return NextResponse.json(
      { 
        error: 'Failed to generate drafts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
