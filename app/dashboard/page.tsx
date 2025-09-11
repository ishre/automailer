"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { SendEmailDialog } from "@/components/send-email-dialog"
import { Send, PieChart, Users, Mail, MessageSquare, Plus, Download, Filter, Search, Wand2, Eye, Loader2, AlertCircle, CheckCircle, X, Repeat } from "lucide-react"
import { toast } from "sonner"
import { ContactTimeline } from "@/components/timeline"

interface Contact {
  id: string
  name: string
  email: string
  company: string | null
  role: string | null
  status: string
  emailOpened: boolean
  openedAt: string | null
  openCount: number
  lastOpenedAt: string | null
  createdAt: string
  updatedAt: string
  // AI Draft Generation Fields
  draftSubject: string | null
  draftBody: string | null
  draftStatus: string | null
  draftGeneratedAt: string | null
  draftError: string | null
  // Follow-up fields
  followUpStage: number
  originalEmailSubject: string | null
  followUp1SentAt: string | null
  followUp2SentAt: string | null
  nextFollowUpAt: string | null
  followUpsCompleted: boolean
  stopFollowUpsManually: boolean
}

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case "Not Sent":
      return "secondary"
    case "Sent":
      return "default"
    case "Opened":
      return "default"
    default:
      return "secondary"
  }
}

const getStatusBadgeColor = (contact: Contact) => {
  if (contact.emailOpened) {
    return "bg-[#059669]/10 text-[#059669]"
  }
  
  switch (contact.status) {
    case "Not Sent":
      return "bg-gray-100 text-gray-700"
    case "Sent":
      return "bg-[#1E40AF]/10 text-[#1E40AF]"
    case "Opened":
      return "bg-[#EA580C]/10 text-[#EA580C]"
    case "Replied":
      return "bg-[#059669]/10 text-[#059669]"
    default:
      return "bg-gray-100 text-gray-700"
  }
}

const getStatusText = (contact: Contact) => {
  if (contact.emailOpened) {
    return `Opened (${contact.openCount}x)`
  }
  return contact.status
}

export default function DashboardPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [animatedRows, setAnimatedRows] = useState<Set<string>>(new Set())
  const [toastShown, setToastShown] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState("")
  const [sortKey, setSortKey] = useState<keyof Contact>("createdAt")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [page, setPage] = useState(1)
  const pageSize = 10
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isBulkSending, setIsBulkSending] = useState(false)
  const [isBulkAIDraftSending, setIsBulkAIDraftSending] = useState(false)
  
  // Draft generation state
  const [generatingDrafts, setGeneratingDrafts] = useState<Set<string>>(new Set())
  const [previewContact, setPreviewContact] = useState<Contact | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [sendingDraft, setSendingDraft] = useState<string | null>(null)
  const [timelineContact, setTimelineContact] = useState<Contact | null>(null)
  const [isTimelineOpen, setIsTimelineOpen] = useState(false)
  const [sendingFollowUp, setSendingFollowUp] = useState<string | null>(null)
  const [sendingBulkFollowUp, setSendingBulkFollowUp] = useState(false)

  useEffect(() => {
    fetchContacts()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Realtime removed; consider Server-Sent Events or periodic light refresh

  const fetchContacts = async () => {
    try {
      const response = await fetch("/api/contacts")
      if (response.ok) {
        const newContacts = await response.json()
        
        console.log("📊 Fetched contacts:", newContacts.length, "total")
        console.log("📊 Sample contact with draft data:", newContacts[0] ? {
          name: newContacts[0].name,
          draftStatus: newContacts[0].draftStatus,
          draftSubject: newContacts[0].draftSubject,
          draftBody: newContacts[0].draftBody?.substring(0, 50) + '...'
        } : 'No contacts')
        
        // Check if any contacts have generated drafts
        const contactsWithDrafts = newContacts.filter((c: Contact) => c.draftStatus === 'Generated')
        console.log("📊 Contacts with generated drafts:", contactsWithDrafts.length)
        contactsWithDrafts.forEach((c: Contact) => {
          console.log(`  - ${c.name}: ${c.draftSubject}`)
        })
        
        // Check for status changes and show toasts
        if (contacts.length > 0) {
          newContacts.forEach((newContact: Contact) => {
            const oldContact = contacts.find((c: Contact) => c.id === newContact.id)
            if (oldContact) {
              // Check for email opens
              if (oldContact.status !== newContact.status && newContact.status === "Opened" && !toastShown.has(newContact.id)) {
                console.log(`🎉 Showing open toast for ${newContact.name}`)
                toast.success(`🎉 ${newContact.name} opened your email`, {
                  duration: 3000,
                })
                
                // Mark toast as shown for this contact
                setToastShown(prev => new Set(prev).add(newContact.id))
                
                // Add to animated rows
                setAnimatedRows(prev => new Set(prev).add(newContact.id))
                
                // Remove from animated rows after animation
                setTimeout(() => {
                  setAnimatedRows(prev => {
                    const newSet = new Set(prev)
                    newSet.delete(newContact.id)
                    return newSet
                  })
                }, 2000)
              }

              // Check for follow-up sends
              if (oldContact.followUp1SentAt !== newContact.followUp1SentAt && newContact.followUp1SentAt && !toastShown.has(`${newContact.id}-followup1`)) {
                console.log(`📧 Follow-up 1 sent to ${newContact.name}`)
                toast.success(`📧 Follow-up 1 sent to ${newContact.name}`, {
                  duration: 3000,
                })
                setToastShown(prev => new Set(prev).add(`${newContact.id}-followup1`))
              }

              if (oldContact.followUp2SentAt !== newContact.followUp2SentAt && newContact.followUp2SentAt && !toastShown.has(`${newContact.id}-followup2`)) {
                console.log(`📧 Follow-up 2 sent to ${newContact.name}`)
                toast.success(`📧 Follow-up 2 sent to ${newContact.name}`, {
                  duration: 3000,
                })
                setToastShown(prev => new Set(prev).add(`${newContact.id}-followup2`))
              }

              // Check for replies
              if (oldContact.status !== newContact.status && newContact.status === "Replied" && !toastShown.has(`${newContact.id}-reply`)) {
                console.log(`💬 Reply received from ${newContact.name}`)
                toast.success(`💬 Reply received from ${newContact.name}`, {
                  duration: 5000,
                })
                setToastShown(prev => new Set(prev).add(`${newContact.id}-reply`))
              }
            }
          })
        }
        
        setContacts(newContacts)
      }
    } catch (error) {
      console.error("Failed to fetch contacts:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendEmail = (contact: Contact) => {
    setSelectedContact(contact)
    setIsDialogOpen(true)
  }

  const handleSendAIDraft = async (contact: Contact) => {
    if (!contact.draftSubject || !contact.draftBody) {
      toast.error('No AI draft available for this contact')
      return
    }

    setSendingDraft(contact.id)
    
    try {
      const response = await fetch('/api/sendEmail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId: contact.id,
          to: contact.email,
          subject: contact.draftSubject,
          body: contact.draftBody
        })
      })

      if (response.ok) {
        toast.success(`AI draft sent to ${contact.name}`)
        // Close preview modal if open
        setIsPreviewOpen(false)
        // Refresh to show updated status
        fetchContacts()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to send AI draft')
      }
    } catch (error) {
      console.error('Error sending AI draft:', error)
      toast.error('Failed to send AI draft')
    } finally {
      setSendingDraft(null)
    }
  }

  const handleEmailSent = () => {
    // Refresh contacts to show updated status
    fetchContacts()
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-semibold text-gray-900 mb-8">Dashboard</h1>
          <Card className="rounded-2xl shadow-sm p-6 bg-white">
            <div className="flex items-center justify-center h-32">
              <div className="text-sm text-gray-600">Loading contacts...</div>
            </div>
          </Card>
        </div>
      </div>
    )
  }
 
  // derived data for stats and table controls
  const totalContacts = contacts.length
  const sentCount = contacts.filter(c => c.status === "Sent" || c.status === "Opened").length
  const openedCount = contacts.filter(c => c.emailOpened).length
  const repliedCount = contacts.filter(c => c.status === "Replied").length
  const totalOpens = contacts.reduce((sum, c) => sum + c.openCount, 0)

  const filtered = contacts.filter(c => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.company || "").toLowerCase().includes(q) ||
      (c.role || "").toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q)
    )
  })

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1
    const av = (a[sortKey] as unknown as string) || ""
    const bv = (b[sortKey] as unknown as string) || ""
    return av > bv ? dir : av < bv ? -dir : 0
  })

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paged = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const setSort = (key: keyof Contact) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  const isAllCurrentPageSelected = paged.length > 0 && paged.every(c => selectedIds.has(c.id))
  const toggleSelectAllCurrent = () => {
    const next = new Set(selectedIds)
    if (isAllCurrentPageSelected) {
      paged.forEach(c => next.delete(c.id))
    } else {
      paged.forEach(c => next.add(c.id))
    }
    setSelectedIds(next)
  }

  const toggleSelectOne = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  const handleBulkSend = async () => {
    if (selectedIds.size === 0) return
    setIsBulkSending(true)
    try {
      const selectedContacts = contacts.filter(c => selectedIds.has(c.id))
      for (const contact of selectedContacts) {
        // Use the existing dialog API endpoint directly for now
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
        const trackingPixel = `<img src="${baseUrl}/api/open/${contact.id}.png" width="1" height="1" style="display:none;" />`
        const subject = `Application for opportunities at ${contact.company || 'your company'}`
        const body = `Dear ${contact.name},\n\nI hope this email finds you well. I am writing to express my interest in exploring opportunities at ${contact.company || 'your company'}.\n\nI am a passionate professional with a strong background in technology and a keen interest in contributing to innovative projects. I believe my skills and experience would be a valuable addition to your team.\n\nI have attached my resume for your review and would welcome the opportunity to discuss how I can contribute to ${(contact.company || 'your company')}'s continued success.\n\nThank you for your time and consideration. I look forward to hearing from you.\n\nBest regards,\nShreyash R Dubey\n\n${trackingPixel}`
        await fetch('/api/sendEmail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contactId: contact.id, to: contact.email, subject, body })
        })
      }
      toast.success(`Queued ${selectedIds.size} email(s) for sending`)
      setSelectedIds(new Set())
      fetchContacts()
    } catch (e) {
      console.error(e)
      toast.error('Bulk send failed')
    } finally {
      setIsBulkSending(false)
    }
  }

  const handleBulkSendAIDrafts = async () => {
    if (selectedIds.size === 0) return
    setIsBulkAIDraftSending(true)
    try {
      const selectedContacts = contacts.filter(c => selectedIds.has(c.id))
      const eligible = selectedContacts.filter(c => c.draftStatus === 'Generated' && !!c.draftSubject && !!c.draftBody)
      if (eligible.length === 0) {
        toast.error('No selected contacts have AI drafts ready')
        return
      }
      for (const contact of eligible) {
        const res = await fetch('/api/sendEmail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contactId: contact.id, to: contact.email, subject: contact.draftSubject, body: contact.draftBody })
        })
        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          console.error('Bulk AI send failed for', contact.id, err)
        }
        // slight delay to avoid rapid bursts
        await new Promise(r => setTimeout(r, 150))
      }
      toast.success(`Sent AI drafts to ${eligible.length} contact(s)`) 
      setSelectedIds(new Set())
      fetchContacts()
    } catch (e) {
      console.error(e)
      toast.error('Bulk AI Draft send failed')
    } finally {
      setIsBulkAIDraftSending(false)
    }
  }

  // Draft generation functions
  const generateDraft = async (contactId: string) => {
    console.log('🎯 Generating draft for contact:', contactId)
    setGeneratingDrafts(prev => new Set(prev).add(contactId))
    try {
      const response = await fetch('/api/generate-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId })
      })
      
      const result = await response.json()
      console.log('📡 Draft generation response:', result)
      
      if (response.ok) {
        toast.success('Draft generated successfully!')
        console.log('🔄 Refreshing contacts after draft generation...')
        // Add a small delay to ensure database is updated
        setTimeout(() => {
          fetchContacts() // Refresh to get updated draft status
        }, 500)
      } else {
        console.error('❌ Draft generation failed:', result)
        if (result.details && (result.details.includes('GEMINI_API_KEY') || result.details.includes('incomplete'))) {
          toast.error('AI service not configured. Please set up your Gemini API key in .env.local', {
            duration: 5000,
            action: {
              label: 'Setup Guide',
              onClick: () => window.open('/SETUP_GEMINI.md', '_blank')
            }
          })
        } else {
          toast.error(`Failed to generate draft: ${result.error}`)
        }
      }
    } catch (error) {
      console.error('Error generating draft:', error)
      toast.error('Failed to generate draft')
    } finally {
      setGeneratingDrafts(prev => {
        const next = new Set(prev)
        next.delete(contactId)
        return next
      })
    }
  }

  const generateBulkDrafts = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select contacts to generate drafts for')
      return
    }
    
    setGeneratingDrafts(prev => {
      const next = new Set(prev)
      selectedIds.forEach(id => next.add(id))
      return next
    })
    
    try {
      const response = await fetch('/api/generate-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bulkContactIds: Array.from(selectedIds) })
      })
      
      if (response.ok) {
        const result = await response.json()
        toast.success(result.message)
        fetchContacts() // Refresh to get updated draft status
        setSelectedIds(new Set()) // Clear selection
      } else {
        const error = await response.json()
        toast.error(`Failed to generate drafts: ${error.error}`)
      }
    } catch (error) {
      console.error('Error generating bulk drafts:', error)
      toast.error('Failed to generate drafts')
    } finally {
      setGeneratingDrafts(prev => {
        const next = new Set(prev)
        selectedIds.forEach(id => next.delete(id))
        return next
      })
    }
  }

  const previewDraft = (contact: Contact) => {
    console.log('👁️ Previewing draft for contact:', contact.name)
    console.log('📄 Draft data:', {
      draftStatus: contact.draftStatus,
      draftSubject: contact.draftSubject,
      draftBody: contact.draftBody?.substring(0, 100) + '...',
      draftGeneratedAt: contact.draftGeneratedAt
    })
    setPreviewContact(contact)
    setIsPreviewOpen(true)
  }

  const getDraftStatusIcon = (contact: Contact) => {
    if (generatingDrafts.has(contact.id)) {
      return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
    }
    
    switch (contact.draftStatus) {
      case 'Generated':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'Failed':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case 'Generating':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      default:
        return <Wand2 className="h-4 w-4 text-gray-400" />
    }
  }

  const getDraftStatusText = (contact: Contact) => {
    if (generatingDrafts.has(contact.id)) {
      return 'Generating...'
    }
    
    switch (contact.draftStatus) {
      case 'Generated':
        return 'Ready'
      case 'Failed':
        return 'Failed'
      case 'Generating':
        return 'Generating...'
      default:
        return 'No Draft'
    }
  }

  const getDraftStatusBadge = (contact: Contact) => {
    if (generatingDrafts.has(contact.id)) {
      return "bg-blue-100 text-blue-800 border-blue-200"
    }
    
    switch (contact.draftStatus) {
      case 'Generated':
        return "bg-green-100 text-green-800 border-green-200"
      case 'Failed':
        return "bg-red-100 text-red-800 border-red-200"
      case 'Generating':
        return "bg-blue-100 text-blue-800 border-blue-200"
      default:
        return "bg-gray-100 text-gray-600 border-gray-200"
    }
  }

  // Follow-up functions
  const handleSendFollowUp = async (contact: Contact, stage: 1 | 2) => {
    setSendingFollowUp(contact.id)
    
    try {
      const response = await fetch('/api/followup/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId: contact.id, stage })
      })

      const result = await response.json()
      
      if (response.ok) {
        toast.success(`Follow-up ${stage} sent to ${contact.name}`)
        fetchContacts() // Refresh to show updated status
      } else {
        toast.error(result.message || `Failed to send follow-up ${stage}`)
      }
    } catch (error) {
      console.error('Error sending follow-up:', error)
      toast.error('Failed to send follow-up')
    } finally {
      setSendingFollowUp(null)
    }
  }

  const handleBulkFollowUp = async (stage: 1 | 2) => {
    if (selectedIds.size === 0) {
      toast.error('Please select contacts to send follow-ups to')
      return
    }

    setSendingBulkFollowUp(true)
    
    try {
      const response = await fetch('/api/followup/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          contactIds: Array.from(selectedIds), 
          stage 
        })
      })

      const result = await response.json()
      
      if (response.ok) {
        toast.success(`Bulk follow-up ${stage} sent to ${result.stats.sent} contacts`)
        setSelectedIds(new Set()) // Clear selection
        fetchContacts() // Refresh to show updated status
      } else {
        toast.error(result.message || `Failed to send bulk follow-up ${stage}`)
      }
    } catch (error) {
      console.error('Error sending bulk follow-up:', error)
      toast.error('Failed to send bulk follow-up')
    } finally {
      setSendingBulkFollowUp(false)
    }
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">Total Contacts</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-2xl font-semibold text-gray-900">{totalContacts}</div>
              <Users className="h-6 w-6 text-indigo-600" />
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">Emails Sent</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-2xl font-semibold text-gray-900">{sentCount}</div>
              <Mail className="h-6 w-6 text-indigo-600" />
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">Opens</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-2xl font-semibold text-gray-900">{openedCount}</div>
              <PieChart className="h-6 w-6 text-green-600" />
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">Total Opens</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-2xl font-semibold text-gray-900">{totalOpens}</div>
              <PieChart className="h-6 w-6 text-orange-600" />
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">Replies</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-2xl font-semibold text-gray-900">{repliedCount}</div>
              <MessageSquare className="h-6 w-6 text-emerald-600" />
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
          <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-2.5 py-1 text-gray-700">● Not Sent</div>
          <div className="inline-flex items-center gap-2 rounded-full px-2.5 py-1" style={{backgroundColor:'#1E40AF1A', color:'#1E40AF'}}>● Sent</div>
          <div className="inline-flex items-center gap-2 rounded-full px-2.5 py-1" style={{backgroundColor:'#0596691A', color:'#059669'}}>● Opened</div>
          <div className="inline-flex items-center gap-2 rounded-full px-2.5 py-1" style={{backgroundColor:'#EA580C1A', color:'#EA580C'}}>● Multiple Opens</div>
          <div className="inline-flex items-center gap-2 rounded-full px-2.5 py-1" style={{backgroundColor:'#0596691A', color:'#059669'}}>● Replied</div>
        </div>
        
        
        {contacts.length === 0 ? (
          <Card className="rounded-2xl shadow-sm p-6 bg-white">
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <h2 className="text-lg text-gray-700 mb-2">No contacts yet</h2>
              <p className="text-sm text-gray-600">Upload a CSV to get started.</p>
            </div>
          </Card>
        ) : (
          <Card className="rounded-2xl shadow-sm p-6 bg-white">
            <CardHeader>
              <CardTitle className="text-base text-gray-800 flex items-center justify-between">
                <span>Contacts ({filtered.length})</span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="h-8 px-3 text-xs">
                    <Plus className="h-3 w-3 mr-1" /> Add Contact
                  </Button>
                  <Button variant="outline" className="h-8 px-3 text-xs">
                    <Download className="h-3 w-3 mr-1" /> Export
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-8 px-3 text-xs"
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/followups', { method: 'POST' })
                        const result = await response.json()
                        if (response.ok) {
                          toast.success(`Processed ${result.stats.processed} contacts, sent ${result.stats.sent} follow-ups`)
                          fetchContacts()
                        } else {
                          toast.error('Failed to process follow-ups')
                        }
                      } catch (error) {
                        console.error('Error processing follow-ups:', error)
                        toast.error('Failed to process follow-ups')
                      }
                    }}
                  >
                    <Repeat className="h-3 w-3 mr-1" /> Process Follow-ups
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-2.5 top-2.5" />
                  <input
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1) }}
                    placeholder="Search name, email, company, status"
                    className="w-full pl-8 pr-3 h-9 rounded-lg border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                {/* Quick filters */}
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="h-9" onClick={() => { setQuery(""); setSortKey("createdAt"); setSortDir("desc"); }}>
                    <Filter className="h-4 w-4 mr-2" /> Reset
                  </Button>
                  <Button variant="outline" className="h-9" onClick={() => setQuery("Opened")}>
                    Recently Opened
                  </Button>
                  <Button variant="outline" className="h-9" onClick={() => setQuery("pending follow-ups")}>Pending F/Us</Button>
                </div>
              </div>
              {selectedIds.size > 0 && (
                <div className="flex items-center justify-between mb-3 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2">
                  <div className="text-xs text-indigo-800">{selectedIds.size} selected</div>
                  <div className="flex items-center gap-2">
                    <Button onClick={handleBulkSend} disabled={isBulkSending} className="h-8 px-3 text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                      {isBulkSending ? 'Sending…' : 'Bulk Send'}
                    </Button>
                    <Button onClick={handleBulkSendAIDrafts} disabled={isBulkAIDraftSending} className="h-8 px-3 text-xs bg-green-600 hover:bg-green-700 text-white">
                      {isBulkAIDraftSending ? 'Sending AI…' : 'Bulk Send AI Drafts'}
                    </Button>
                    <Button onClick={generateBulkDrafts} disabled={Array.from(selectedIds).some(id => generatingDrafts.has(id))} className="h-8 px-3 text-xs bg-purple-600 hover:bg-purple-700 text-white">
                      <Wand2 className="h-3 w-3 mr-1" />
                      {Array.from(selectedIds).some(id => generatingDrafts.has(id)) ? 'Generating…' : 'Generate Drafts'}
                    </Button>
                    <Button onClick={() => handleBulkFollowUp(1)} disabled={sendingBulkFollowUp} className="h-8 px-3 text-xs bg-orange-600 hover:bg-orange-700 text-white">
                      {sendingBulkFollowUp ? 'Sending…' : 'Bulk Follow-up 1'}
                    </Button>
                    <Button onClick={() => handleBulkFollowUp(2)} disabled={sendingBulkFollowUp} className="h-8 px-3 text-xs bg-red-600 hover:bg-red-700 text-white">
                      {sendingBulkFollowUp ? 'Sending…' : 'Bulk Follow-up 2'}
                    </Button>
                    <Button variant="outline" className="h-8 px-3 text-xs" onClick={async () => { if (!selectedIds.size) return; if (!confirm(`Delete ${selectedIds.size} selected?`)) return; const res = await fetch('/api/contacts', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: Array.from(selectedIds) }) }); if (res.ok) { toast.success('Deleted'); setSelectedIds(new Set()); fetchContacts(); } else { toast.error('Delete failed'); } }}>Bulk Delete</Button>
                    <Button variant="outline" className="h-8 px-3 text-xs">Bulk Export</Button>
                    <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => setSelectedIds(new Set())}>Clear</Button>
                  </div>
                </div>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={isAllCurrentPageSelected}
                        onChange={toggleSelectAllCurrent}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </TableHead>
                    <TableHead onClick={() => setSort("name")} className="text-sm text-gray-600 cursor-pointer select-none">Name {sortKey==="name" ? (sortDir==="asc"?"▲":"▼"):""}</TableHead>
                    <TableHead onClick={() => setSort("email")} className="text-sm text-gray-600 cursor-pointer select-none">Email {sortKey==="email" ? (sortDir==="asc"?"▲":"▼"):""}</TableHead>
                    <TableHead onClick={() => setSort("company")} className="text-sm text-gray-600 cursor-pointer select-none">Company {sortKey==="company" ? (sortDir==="asc"?"▲":"▼"):""}</TableHead>
                    <TableHead onClick={() => setSort("role")} className="text-sm text-gray-600 cursor-pointer select-none">Role {sortKey==="role" ? (sortDir==="asc"?"▲":"▼"):""}</TableHead>
                    <TableHead onClick={() => setSort("status")} className="text-sm text-gray-600 cursor-pointer select-none">Status {sortKey==="status" ? (sortDir==="asc"?"▲":"▼"):""}</TableHead>
                    <TableHead className="text-sm text-gray-600">Draft Status</TableHead>
                    <TableHead className="text-sm text-gray-600">Follow-ups</TableHead>
                    <TableHead className="text-sm text-gray-600">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {paged.map((contact) => (
                      <motion.tr
                        key={contact.id}
                        initial={{ opacity: 0 }}
                        animate={{ 
                          opacity: 1,
                          backgroundColor: animatedRows.has(contact.id) ? "#dcfce7" : "transparent"
                        }}
                        transition={{ 
                          duration: 0.3,
                          backgroundColor: { duration: 2 }
                        }}
                        className="border-b"
                      >
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={`Select ${contact.name}`}
                            checked={selectedIds.has(contact.id)}
                            onChange={() => toggleSelectOne(contact.id)}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {contact.name}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {contact.email}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {contact.company || "-"}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {contact.role || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant={getStatusBadgeVariant(contact.status)}
                              className={getStatusBadgeColor(contact)}
                            >
                              {getStatusText(contact)}
                            </Badge>
                            {contact.emailOpened && contact.lastOpenedAt && (
                              <div className="text-xs text-gray-500">
                                Last opened: {new Date(contact.lastOpenedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center gap-2 px-2 py-1 rounded-full border text-xs font-medium ${getDraftStatusBadge(contact)}`}>
                            {getDraftStatusIcon(contact)}
                            <span>{getDraftStatusText(contact)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1 text-xs text-gray-700">
                            <div>
                              <span className="font-medium">Stage:</span> {contact.followUpStage || 0} / 2 {contact.followUpsCompleted ? '(done)' : ''}
                            </div>
                            {contact.nextFollowUpAt && !contact.followUpsCompleted && !contact.stopFollowUpsManually && (
                              <div>
                                <span className="font-medium">Next:</span> {new Date(contact.nextFollowUpAt).toLocaleString()}
                              </div>
                            )}
                            {(contact.followUp1SentAt || contact.followUp2SentAt) && (
                              <div className="flex gap-2">
                                {contact.followUp1SentAt && <span>F1: {new Date(contact.followUp1SentAt).toLocaleDateString()}</span>}
                                {contact.followUp2SentAt && <span>F2: {new Date(contact.followUp2SentAt).toLocaleDateString()}</span>}
                              </div>
                            )}
                            {contact.stopFollowUpsManually && (
                              <span className="text-red-600">Stopped</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {contact.draftStatus === 'Generated' ? (
                              <div className="flex items-center gap-1">
                                {/* Primary Action - Send AI Draft */}
                                <Button
                                  size="sm"
                                  onClick={() => handleSendAIDraft(contact)}
                                  disabled={contact.status === "Sent" || contact.status === "Opened" || sendingDraft === contact.id}
                                  className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-xs h-8 px-3 shadow-md"
                                  title="Send AI-generated email immediately"
                                >
                                  {sendingDraft === contact.id ? (
                                    <>
                                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                      Sending...
                                    </>
                                  ) : (
                                    <>
                                      <Send className="h-3 w-3 mr-1" />
                                      Send
                                    </>
                                  )}
                                </Button>
                                
                                {/* Secondary Actions - Dropdown or compact buttons */}
                                <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    onClick={() => previewDraft(contact)}
                                    className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs h-8 px-2 shadow-md"
                                    title="Preview AI draft"
                                  >
                                    <Eye className="h-3 w-3" />
                                  </Button>
                                  
                                  <Button
                                    size="sm"
                                    onClick={() => handleSendEmail(contact)}
                                    disabled={contact.status === "Sent" || contact.status === "Opened"}
                                    className="bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white text-xs h-8 px-2 shadow-md"
                                    title="Custom send with manual editing"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                {/* Primary Action - Send Email */}
                                <Button
                                  size="sm"
                                  onClick={() => handleSendEmail(contact)}
                                  disabled={contact.status === "Sent" || contact.status === "Opened"}
                                  className="bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white text-xs h-8 px-3 shadow-md"
                                  title="Send custom email"
                                >
                                  <Send className="h-3 w-3 mr-1" />
                                  Send
                                </Button>
                                
                                {/* Secondary Action - Generate Draft */}
                                {!generatingDrafts.has(contact.id) && (
                                  <Button
                                    size="sm"
                                    onClick={() => generateDraft(contact.id)}
                                    className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-xs h-8 px-2 shadow-md"
                                    title="Generate AI draft"
                                  >
                                    <Wand2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                            )}

                            {/* Timeline button */}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2 text-xs"
                              onClick={() => { setTimelineContact(contact); setIsTimelineOpen(true) }}
                              title="View timeline"
                            >
                              Timeline
                            </Button>
                            
                            {/* Follow-up controls */}
                            {contact.followUpStage === 0 && !contact.followUpsCompleted && !contact.stopFollowUpsManually && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-2 text-xs bg-orange-100 hover:bg-orange-200 text-orange-700 border-orange-300"
                                onClick={() => handleSendFollowUp(contact, 1)}
                                disabled={sendingFollowUp === contact.id}
                                title="Send Follow-up 1"
                              >
                                {sendingFollowUp === contact.id ? 'Sending...' : 'F/Up 1'}
                              </Button>
                            )}
                            {contact.followUpStage === 1 && !contact.followUpsCompleted && !contact.stopFollowUpsManually && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-2 text-xs bg-red-100 hover:bg-red-200 text-red-700 border-red-300"
                                onClick={() => handleSendFollowUp(contact, 2)}
                                disabled={sendingFollowUp === contact.id}
                                title="Send Follow-up 2"
                              >
                                {sendingFollowUp === contact.id ? 'Sending...' : 'F/Up 2'}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2 text-xs"
                              onClick={async () => {
                                if (contact.stopFollowUpsManually) return
                                await fetch('/api/followups/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contactId: contact.id }) })
                                toast.success('Follow-ups stopped')
                                fetchContacts()
                              }}
                              disabled={contact.stopFollowUpsManually || contact.followUpsCompleted}
                              title={contact.stopFollowUpsManually ? 'Already stopped' : 'Stop follow-ups'}
                            >
                              Stop F/Us
                            </Button>

                            {/* Delete Button - Always visible but smaller */}
                            <button
                              onClick={async () => { if (!confirm(`Delete ${contact.name}?`)) return; const res = await fetch('/api/contacts', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [contact.id] }) }); if (res.ok) { toast.success('Deleted'); fetchContacts(); } else { toast.error('Delete failed'); } }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                              title="Delete contact"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
              <div className="flex items-center justify-between pt-4">
                <div className="text-xs text-gray-500">
                  Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, sorted.length)} of {sorted.length}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="h-8 px-3 text-xs" disabled={currentPage===1} onClick={() => setPage(1)}>First</Button>
                  <Button variant="outline" className="h-8 px-3 text-xs" disabled={currentPage===1} onClick={() => setPage(currentPage-1)}>Prev</Button>
                  <div className="text-xs text-gray-600">Page {currentPage} / {totalPages}</div>
                  <Button variant="outline" className="h-8 px-3 text-xs" disabled={currentPage===totalPages} onClick={() => setPage(currentPage+1)}>Next</Button>
                  <Button variant="outline" className="h-8 px-3 text-xs" disabled={currentPage===totalPages} onClick={() => setPage(totalPages)}>Last</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <SendEmailDialog
        contact={selectedContact}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onEmailSent={handleEmailSent}
      />

      {/* Draft Preview Modal */}
      {isPreviewOpen && previewContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto transition-all duration-300 ${sendingDraft === previewContact.id ? 'scale-105 shadow-2xl' : ''}`}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Email Draft Preview
                </h2>
                <button
                  onClick={() => setIsPreviewOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Contact Information</h3>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p><strong>Name:</strong> {previewContact.name}</p>
                    <p><strong>Email:</strong> {previewContact.email}</p>
                    <p><strong>Company:</strong> {previewContact.company || 'Not specified'}</p>
                    <p><strong>Role:</strong> {previewContact.role || 'Not specified'}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Subject Line</h3>
                  <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                    <p className="text-gray-900 font-medium">{previewContact.draftSubject || 'No subject available'}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Email Body</h3>
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="whitespace-pre-wrap text-gray-900 leading-relaxed">
                      {previewContact.draftBody || 'No body available'}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-gray-500">
                    Generated on {previewContact.draftGeneratedAt ? new Date(previewContact.draftGeneratedAt).toLocaleString() : 'Unknown'}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setIsPreviewOpen(false)}
                    >
                      Close
                    </Button>
                    <Button
                      onClick={() => handleSendAIDraft(previewContact)}
                      disabled={sendingDraft === previewContact.id}
                      className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sendingDraft === previewContact.id ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Send This Draft
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Modal */}
      {isTimelineOpen && timelineContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Contact Timeline</h2>
                <button onClick={() => setIsTimelineOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <ContactTimeline contact={{
                name: timelineContact.name,
                status: timelineContact.status,
                originalSentAt: (timelineContact as unknown as { originalSentAt?: string | null }).originalSentAt || null,
                openedAt: timelineContact.openedAt,
                replyDetectedAt: (timelineContact as unknown as { replyDetectedAt?: string | null }).replyDetectedAt || null,
                followUp1SentAt: (timelineContact as unknown as { followUp1SentAt?: string | null }).followUp1SentAt || null,
                followUp2SentAt: (timelineContact as unknown as { followUp2SentAt?: string | null }).followUp2SentAt || null,
                nextFollowUpAt: (timelineContact as unknown as { nextFollowUpAt?: string | null }).nextFollowUpAt || null,
                followUpsCompleted: (timelineContact as unknown as { followUpsCompleted?: boolean }).followUpsCompleted || false,
              }} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
