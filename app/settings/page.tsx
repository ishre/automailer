"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function SettingsPage() {
  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">Settings</h1>
        
        <Card className="rounded-2xl shadow-sm p-6 bg-white">
          <CardHeader>
            <CardTitle className="text-lg text-gray-700">
              Coming Soon
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Settings functionality will be available in future updates.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
