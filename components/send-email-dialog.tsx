"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Send, X } from "lucide-react"

interface Contact {
  id: string
  name: string
  email: string
  company: string | null
  role: string | null
  status: string
}

interface SendEmailDialogProps {
  contact: Contact | null
  isOpen: boolean
  onClose: () => void
  onEmailSent: () => void
}

const emailTemplate = `Dear {Name},

I hope this email finds you well. I am writing to express my interest in exploring opportunities at {Company}.

I am a passionate professional with a strong background in technology and a keen interest in contributing to innovative projects. I believe my skills and experience would be a valuable addition to your team.

I have attached my resume for your review and would welcome the opportunity to discuss how I can contribute to {Company}'s continued success.

Thank you for your time and consideration. I look forward to hearing from you.

Best regards,
[Your Name]

{TrackingPixel}`

export function SendEmailDialog({ contact, isOpen, onClose, onEmailSent }: SendEmailDialogProps) {
  const [isSending, setIsSending] = useState(false)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")

  // Initialize form when dialog opens
  const handleOpenChange = (open: boolean) => {
    if (open && contact) {
      setSubject(`Application for opportunities at ${contact.company || "your company"}`)
      
      // Create tracking pixel HTML
      const trackingPixel = `<img src="${window.location.origin}/api/open/${contact.id}.png" width="1" height="1" style="display:none;" />`
      
      // Replace placeholders in template
      const processedBody = emailTemplate
        .replace(/{Name}/g, contact.name)
        .replace(/{Company}/g, contact.company || "your company")
        .replace(/{TrackingPixel}/g, trackingPixel)
      
      setBody(processedBody)
    } else if (!open) {
      setSubject("")
      setBody("")
    }
    if (!open) {
      onClose()
    }
  }

  const handleSend = async () => {
    if (!contact) return

    setIsSending(true)

    try {
      const response = await fetch("/api/sendEmail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contactId: contact.id,
          to: contact.email,
          subject,
          body,
        }),
      })

      if (response.ok) {
        toast.success("Email sent successfully")
        onEmailSent()
        onClose()
      } else {
        const error = await response.json()
        toast.error(error.message || "Failed to send email")
      }
    } catch (error) {
      console.error("Send email error:", error)
      toast.error("Failed to send email")
    } finally {
      setIsSending(false)
    }
  }

  if (!contact) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-lg text-gray-700">
            Send Email to {contact.name}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600">
            Preview and send your email to {contact.email}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-sm text-gray-600">
              Subject
            </Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="text-sm text-gray-600"
              placeholder="Email subject"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="body" className="text-sm text-gray-600">
              Message
            </Label>
            <Textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[200px] text-sm text-gray-600"
              placeholder="Email body"
            />
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="text-xs text-gray-600">
              <strong>Note:</strong> resume.pdf will be automatically attached to this email.
            </p>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSending}
            className="text-sm"
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={isSending || !subject.trim() || !body.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
          >
            {isSending ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Sending...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Send className="h-4 w-4" />
                <span>Send Email</span>
              </div>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
