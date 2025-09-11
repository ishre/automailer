"use client"

import { Badge } from "@/components/ui/badge"
import { Mail, Eye, Reply, Clock, CheckCircle, Calendar, Repeat } from "lucide-react"

type TimelineEvent = {
  icon: "sent" | "opened" | "reply" | "followup1" | "followup2" | "final" | "scheduled"
  label: string
  at?: string | null
  color?: string
}

export function ContactTimeline({
  contact,
}: {
  contact: {
    name: string
    status: string
    originalSentAt?: string | null
    openedAt?: string | null
    replyDetectedAt?: string | null
    followUp1SentAt?: string | null
    followUp2SentAt?: string | null
    nextFollowUpAt?: string | null
    followUpsCompleted?: boolean
  }
}) {
  const items: TimelineEvent[] = []
  if (contact.originalSentAt) items.push({ icon: "sent", label: "Email Sent", at: contact.originalSentAt, color: "#1E40AF" })
  if (contact.openedAt) items.push({ icon: "opened", label: "First Open", at: contact.openedAt, color: "#059669" })
  if (contact.followUp1SentAt) items.push({ icon: "followup1", label: "Follow-up 1 Sent", at: contact.followUp1SentAt, color: "#2563EB" })
  if (contact.followUp2SentAt) items.push({ icon: "followup2", label: "Follow-up 2 Sent", at: contact.followUp2SentAt, color: "#2563EB" })
  if (contact.nextFollowUpAt && !contact.followUpsCompleted) items.push({ icon: "scheduled", label: "Next Follow-up Scheduled", at: contact.nextFollowUpAt, color: "#7C3AED" })
  if (contact.replyDetectedAt) items.push({ icon: "reply", label: "Reply Received", at: contact.replyDetectedAt, color: "#16A34A" })
  items.push({ icon: "final", label: `Status: ${contact.status}`, at: undefined, color: "#111827" })

  const renderIcon = (t: TimelineEvent) => {
    const cls = "h-4 w-4"
    switch (t.icon) {
      case "sent": return <Mail className={cls} />
      case "opened": return <Eye className={cls} />
      case "reply": return <Reply className={cls} />
      case "followup1": return <Repeat className={cls} />
      case "followup2": return <Repeat className={cls} />
      case "scheduled": return <Clock className={cls} />
      default: return <CheckCircle className={cls} />
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-gray-500" />
        <div className="text-sm text-gray-700">Journey for {contact.name}</div>
      </div>
      <ol className="relative border-s border-gray-200 ms-3">
        {items.map((t, idx) => (
          <li key={idx} className="mb-6 ms-4">
            <span className="absolute -start-1.5 flex h-3 w-3 items-center justify-center rounded-full border border-white" style={{ backgroundColor: t.color }} />
            <div className="flex items-center gap-2">
              <div className="text-gray-700" style={{ color: t.color }}>{renderIcon(t)}</div>
              <span className="text-sm font-medium" style={{ color: t.color }}>{t.label}</span>
              {t.at && (
                <Badge variant="secondary" className="ml-1">
                  {new Date(t.at).toLocaleString()}
                </Badge>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}


