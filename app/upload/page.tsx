"use client"

import { useState, useRef } from "react"
import Papa from "papaparse"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Upload as UploadIcon, FileText } from "lucide-react"

interface CSVRow {
  name: string
  email: string
  company?: string
  role?: string
}

export default function UploadPage() {
  const [isUploading, setIsUploading] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileName(file.name)
      setSelectedFile(file)
    } else {
      setFileName(null)
      setSelectedFile(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedFile) {
      toast.error("Please select a file")
      return
    }

    if (!selectedFile.name.endsWith(".csv")) {
      toast.error("Please select a CSV file")
      return
    }

    setIsUploading(true)

    try {
      // Parse CSV
      const csvData = await new Promise<CSVRow[]>((resolve, reject) => {
        Papa.parse(selectedFile, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            if (results.errors.length > 0) {
              reject(new Error("CSV parsing failed"))
              return
            }
            resolve(results.data as CSVRow[])
          },
          error: (error) => {
            reject(error)
          },
        })
      })

      // Validate required fields
      const validData = csvData.filter((row) => row.name && row.email)
      if (validData.length === 0) {
        toast.error("No valid contacts found. Please ensure your CSV has 'name' and 'email' columns.")
        return
      }

      // Send to API
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validData),
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`Successfully uploaded ${result.count} contacts`)
        // Reset form
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
        setFileName(null)
        setSelectedFile(null)
      } else {
        const error = await response.json()
        toast.error(error.message || "Upload failed")
      }
    } catch (error) {
      console.error("Upload error:", error)
      toast.error("Failed to process CSV file")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-8">Upload Contacts</h1>
        
        <Card className="rounded-2xl shadow-sm p-6 bg-white">
          <CardHeader>
            <CardTitle className="text-lg text-gray-700">
              Upload CSV File
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="file" className="text-sm text-gray-600">
                  CSV File
                </Label>
                <div className="flex items-center space-x-4">
                  <Input
                    ref={fileInputRef}
                    id="file"
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="text-sm text-gray-600"
                  />
                  {fileName && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <FileText className="h-4 w-4" />
                      <span>{fileName}</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  CSV should contain columns: name, email, company (optional), role (optional)
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">CSV Format Example:</h3>
                <pre className="text-xs text-gray-600 bg-white p-2 rounded border">
{`name,email,company,role
John Doe,john@example.com,Acme Corp,Manager
Jane Smith,jane@example.com,Tech Inc,Developer`}
                </pre>
              </div>

              <Button
                type="submit"
                disabled={isUploading || !selectedFile}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
              >
                {isUploading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Uploading...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <UploadIcon className="h-4 w-4" />
                    <span>Upload Contacts</span>
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
