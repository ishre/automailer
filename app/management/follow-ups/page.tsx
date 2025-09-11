"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface Contact {
  id: string
  name: string
  email: string
  company: string | null
  followUpCount: number
  nextFollowUpAt: string | null
  followUpsCompleted: boolean
  stopFollowUpsManually: boolean
}

export default function FollowUpsManagementPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)

  const fetchUpcoming = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/followups')
      if (res.ok) {
        const data = await res.json()
        setContacts(data)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUpcoming() }, [])

  const runNow = async () => {
    setPosting(true)
    try {
      await fetch('/api/followups', { method: 'POST' })
      await fetchUpcoming()
    } finally {
      setPosting(false)
    }
  }

  const stop = async (id: string) => {
    await fetch('/api/followups/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contactId: id }) })
    await fetchUpcoming()
  }

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Follow-ups Management</h1>
          <Button onClick={runNow} disabled={posting} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {posting ? 'Running…' : 'Run Now'}
          </Button>
        </div>

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-base text-gray-800">Scheduled Follow-ups</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-sm text-gray-600">Loading…</div>
            ) : contacts.length === 0 ? (
              <div className="text-sm text-gray-600">No upcoming follow-ups.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Count</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="text-sm text-gray-700">{c.name}</TableCell>
                      <TableCell className="text-sm text-gray-700">{c.email}</TableCell>
                      <TableCell className="text-sm text-gray-700">{c.company || '-'}</TableCell>
                      <TableCell className="text-sm text-gray-700">{c.followUpCount} / 2</TableCell>
                      <TableCell className="text-sm text-gray-700">{c.nextFollowUpAt ? new Date(c.nextFollowUpAt).toLocaleString() : '-'}</TableCell>
                      <TableCell className="text-sm text-gray-700">{c.stopFollowUpsManually ? 'Stopped' : c.followUpsCompleted ? 'Completed' : 'Scheduled'}</TableCell>
                      <TableCell>
                        <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => stop(c.id)} disabled={c.stopFollowUpsManually || c.followUpsCompleted}>Stop</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


