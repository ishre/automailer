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
import { Send } from "lucide-react"
import { toast } from "sonner"

interface Contact {
  id: string
  name: string
  email: string
  company: string | null
  role: string | null
  status: string
  createdAt: string
  updatedAt: string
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

const getStatusBadgeColor = (status: string) => {
  switch (status) {
    case "Not Sent":
      return "bg-gray-100 text-gray-800"
    case "Sent":
      return "bg-indigo-100 text-indigo-800"
    case "Opened":
      return "bg-green-100 text-green-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function DashboardPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [animatedRows, setAnimatedRows] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchContacts()
    
    // Poll for status updates every 5 seconds
    const interval = setInterval(fetchContacts, 5000)
    return () => clearInterval(interval)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchContacts = async () => {
    try {
      const response = await fetch("/api/contacts")
      if (response.ok) {
        const newContacts = await response.json()
        
        // Check for status changes and show toasts
        if (contacts.length > 0) {
          newContacts.forEach((newContact: Contact) => {
            const oldContact = contacts.find(c => c.id === newContact.id)
            if (oldContact && oldContact.status !== newContact.status) {
              if (newContact.status === "Opened") {
                toast.success(`Contact ${newContact.name} opened your email 🎉`, {
                  duration: 3000,
                })
                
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

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">Dashboard</h1>
        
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
              <CardTitle className="text-lg text-gray-700">
                Contacts ({contacts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-sm text-gray-600">Name</TableHead>
                    <TableHead className="text-sm text-gray-600">Email</TableHead>
                    <TableHead className="text-sm text-gray-600">Company</TableHead>
                    <TableHead className="text-sm text-gray-600">Role</TableHead>
                    <TableHead className="text-sm text-gray-600">Status</TableHead>
                    <TableHead className="text-sm text-gray-600">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {contacts.map((contact) => (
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
                          <Badge
                            variant={getStatusBadgeVariant(contact.status)}
                            className={getStatusBadgeColor(contact.status)}
                          >
                            {contact.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            onClick={() => handleSendEmail(contact)}
                            disabled={contact.status === "Sent" || contact.status === "Opened"}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 px-3"
                          >
                            <Send className="h-3 w-3 mr-1" />
                            Send Email
                          </Button>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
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
    </div>
  )
}
