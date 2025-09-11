"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emailUser, setEmailUser] = useState("")
  const [emailSignature, setEmailSignature] = useState("")
  const [followUpDays, setFollowUpDays] = useState(7)
  const [notifyOpens, setNotifyOpens] = useState(true)
  const [profileName, setProfileName] = useState("")

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/settings")
        if (res.ok) {
          const s = await res.json()
          if (s) {
            setEmailUser(s.emailUser || "")
            setEmailSignature(s.emailSignature || "")
            setFollowUpDays(s.followUpDays ?? 7)
            setNotifyOpens(s.notifyOpens ?? true)
            setProfileName(s.profileName || "")
          }
        }
      } catch (e) {
        console.error(e)
        toast.error("Failed to load settings")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailUser, emailSignature, followUpDays, notifyOpens, profileName })
      })
      if (res.ok) {
        toast.success("Settings saved")
      } else {
        const err = await res.json()
        toast.error(err.message || "Failed to save settings")
      }
    } catch (e) {
      console.error(e)
      toast.error("Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">Settings</h1>

        <div className="grid grid-cols-1 gap-6">
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg text-gray-800">Gmail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-sm text-gray-600">Gmail Address</Label>
                <Input value={emailUser} onChange={(e) => setEmailUser(e.target.value)} placeholder="you@example.com" />
              </div>
              <p className="text-xs text-gray-500">Uses environment variables EMAIL_USER and EMAIL_APP_PASSWORD to send mail.</p>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg text-gray-800">Signature</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label className="text-sm text-gray-600">Email Signature</Label>
              <Textarea value={emailSignature} onChange={(e) => setEmailSignature(e.target.value)} className="min-h-[120px]" placeholder="--\nYour Name\nYour Title" />
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg text-gray-800">Follow-ups & Notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-sm text-gray-600">Follow-up after (days)</Label>
                <Input type="number" min={1} value={followUpDays} onChange={(e) => setFollowUpDays(parseInt(e.target.value || "7", 10))} />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={notifyOpens} onChange={(e) => setNotifyOpens(e.target.checked)} className="h-4 w-4" />
                Notify when email is opened
              </label>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-lg text-gray-800">Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label className="text-sm text-gray-600">Display Name</Label>
              <Input value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder="Your Name" />
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex justify-end">
          <Button onClick={handleSave} disabled={saving || loading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>
    </div>
  )
}
