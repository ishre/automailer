import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const client = prisma as unknown as { settings?: { findUnique: (args: { where: { id: string } }) => Promise<unknown> } }
    if (!client.settings) {
      // Prisma client not generated with Settings yet (migration not applied)
      return NextResponse.json({}, { status: 200 })
    }
    const settings = await client.settings.findUnique({ where: { id: "default" } })
    return NextResponse.json(settings || {})
  } catch (error) {
    console.error("Failed to load settings:", error)
    return NextResponse.json({ message: "Failed to load settings" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const client = prisma as unknown as { 
      settings?: { 
        upsert: (args: { 
          where: { id: string }, 
          create: Record<string, unknown>, 
          update: Record<string, unknown> 
        }) => Promise<unknown> 
      } 
    }
    if (!client.settings) {
      return NextResponse.json({ message: "Settings table not available. Run migrations." }, { status: 400 })
    }
    const saved = await client.settings.upsert({
      where: { id: "default" },
      create: { id: "default", ...data },
      update: { ...data },
    })
    return NextResponse.json(saved)
  } catch (error) {
    console.error("Failed to save settings:", error)
    return NextResponse.json({ message: "Failed to save settings" }, { status: 500 })
  }
}


