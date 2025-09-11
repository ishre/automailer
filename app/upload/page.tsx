"use client"

import { useState, useRef } from "react"
import Papa from "papaparse"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Upload as UploadIcon, FileText } from "lucide-react"
import Link from "next/link"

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
  const [rowsPreview, setRowsPreview] = useState<CSVRow[]>([])
  const [mapping, setMapping] = useState<{ name: string; email: string; company?: string; role?: string }>({ name: "name", email: "email", company: "company", role: "role" })
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileName(file.name)
      setSelectedFile(file)
      parsePreview(file)
    } else {
      setFileName(null)
      setSelectedFile(null)
      setRowsPreview([])
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      setFileName(file.name)
      setSelectedFile(file)
      parsePreview(file)
    }
  }

  const parsePreview = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      preview: 10,
      complete: (results) => {
        setRowsPreview(results.data as CSVRow[])
      },
    })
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
            // Remap columns based on mapping
            const raw = results.data as Record<string, unknown>[]
            const remapped = raw.map((r) => ({
              name: r[mapping.name] || r.name,
              email: r[mapping.email] || r.email,
              company: r[mapping.company || "company"],
              role: r[mapping.role || "role"],
            })) as CSVRow[]
            resolve(remapped)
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
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 text-center ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'}`}
              >
                <div className="flex flex-col items-center gap-2">
                  <UploadIcon className="h-6 w-6 text-gray-500" />
                  <div className="text-sm text-gray-700">Drag & drop your CSV here</div>
                  <div className="text-xs text-gray-500">or</div>
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-8 px-3 text-xs">Browse files</Button>
                </div>
              </div>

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

              {rowsPreview.length > 0 && (
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="text-sm font-medium text-gray-800 mb-3">Preview ({rowsPreview.length} rows)</div>
                  <div className="overflow-auto">
                    <table className="w-full text-xs text-left text-gray-700">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-2 py-1">name</th>
                          <th className="px-2 py-1">email</th>
                          <th className="px-2 py-1">company</th>
                          <th className="px-2 py-1">role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rowsPreview.slice(0,5).map((r, i) => (
                          <tr key={i} className="border-b">
                            <td className="px-2 py-1">{r.name}</td>
                            <td className="px-2 py-1">{r.email}</td>
                            <td className="px-2 py-1">{r.company || '-'}</td>
                            <td className="px-2 py-1">{r.role || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-gray-200 p-4">
                <div className="text-sm font-medium text-gray-800 mb-2">Column Mapping</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(["name","email","company","role"] as const).map((key) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-xs text-gray-600">{key} column</Label>
                      <Input
                        value={mapping[key] || ""}
                        onChange={(e) => setMapping(prev => ({ ...prev, [key]: e.target.value }))}
                        placeholder={`CSV header for ${key}`}
                        className="h-9 text-sm"
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-gray-500">Set the CSV header names that map to each field. Defaults provided.</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">CSV Format Example:</h3>
                <pre className="text-xs text-gray-600 bg-white p-2 rounded border">
{`name,email,company,role
John Doe,john@example.com,Acme Corp,Manager
Jane Smith,jane@example.com,Tech Inc,Developer`}
                </pre>
                <div className="mt-2">
                  <Link href="/sample-contacts.csv" className="text-xs text-indigo-600 hover:underline">Download sample CSV</Link>
                </div>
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
