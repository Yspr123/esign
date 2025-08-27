"use client"

import type React from "react"


import { useState, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Upload, FileText, File } from "lucide-react"

import { PDFViewer } from "@/components/ui/foundations/PdfViewer"
import { ElementSidebar, type ElementType } from "@/components/ui/foundations/ElementSidebar"
import { PDFDocument, rgb } from "pdf-lib"
import { toast } from "sonner"

export default function DocumentEditor() {
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [draggedElement, setDraggedElement] = useState<ElementType | null>(null)


  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }, [])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    handleFiles(files)
  }, [])

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return

    const file = files[0]
    const validTypes = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]

    if (!validTypes.includes(file.type)) {
      toast.error("Please upload a PDF or DOCX file.")
       
     
      return
    }

    setIsProcessing(true)

    try {
      let processedFile = file

      if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        toast.success("Your Word document is being converted...")

        await new Promise((resolve) => setTimeout(resolve, 2000))

        const pdfDoc = await PDFDocument.create()
        const page = pdfDoc.addPage([612, 792]) // Standard letter size

        page.drawText("Document converted from DOCX", {
          x: 50,
          y: 750,
          size: 16,
          color: rgb(0, 0, 0),
        })

        page.drawText(`Original file: ${file.name}`, {
          x: 50,
          y: 720,
          size: 12,
          color: rgb(0.5, 0.5, 0.5),
        })

        page.drawText("This is a mock conversion for MVP demonstration.", {
          x: 50,
          y: 690,
          size: 10,
          color: rgb(0.7, 0.7, 0.7),
        })

        page.drawText("In production, this would contain the actual converted content.", {
          x: 50,
          y: 670,
          size: 10,
          color: rgb(0.7, 0.7, 0.7),
        })

        const pdfBytes = await pdfDoc.save()

        const base64String = btoa(String.fromCharCode(...Array.from(pdfBytes)))
        const dataUrl = `data:application/pdf;base64,${base64String}`

        // Create a File-like object with the data URL
        const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" })
        Object.defineProperty(blob, "name", {
          value: file.name.replace(".docx", ".pdf"),
          writable: false,
          enumerable: true,
        })
        Object.defineProperty(blob, "lastModified", {
          value: Date.now(),
          writable: false,
          enumerable: true,
        })
        // Add data URL property for stable PDF access
        Object.defineProperty(blob, "dataUrl", {
          value: dataUrl,
          writable: false,
          enumerable: true,
        })

        processedFile = blob as File & { dataUrl: string }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1500))

        const arrayBuffer = await file.arrayBuffer()
        const base64String = btoa(String.fromCharCode(...Array.from(new Uint8Array(arrayBuffer))))
        const dataUrl = `data:application/pdf;base64,${base64String}`

        Object.defineProperty(file, "dataUrl", {
          value: dataUrl,
          writable: false,
          enumerable: true,
        })

        processedFile = file as File & { dataUrl: string }
      }

      setUploadedFile(processedFile)
      toast.success(`${processedFile.name} is ready for editing.`)
    } catch (error) {
      console.error("[v0] File processing error:", error)
      toast.error("There was an error processing your file.")
    } finally {
      setIsProcessing(false)
    }
  }

  const handlePageClick = useCallback((pageNumber: number, x: number, y: number) => {
    console.log(`Clicked on page ${pageNumber} at coordinates (${x}, ${y})`)
  }, [])

  const handleElementDragStart = useCallback((elementType: ElementType) => {
    setDraggedElement(elementType)
  }, [])

  const handleElementDragEnd = useCallback(() => {
    setDraggedElement(null)
  }, [])

  const resetUpload = () => {
    setUploadedFile(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="border-b border-border/50 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-lg">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">DocuEdit Pro</h1>
                <p className="text-sm text-slate-600">Professional document editing</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {!uploadedFile ? (
          <div className="mx-auto max-w-2xl">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-bold text-slate-900 mb-4">Upload Document</h2>
              <p className="text-slate-600 text-lg">Upload PDF or DOCX files and add interactive elements with ease</p>
            </div>

            <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
              <CardContent className="p-8">
                <div
                  className={`relative rounded-2xl border-2 border-dashed p-12 text-center transition-all duration-200 ${
                    dragActive
                      ? "border-blue-400 bg-blue-50 scale-[1.02]"
                      : "border-slate-300 hover:border-blue-400 hover:bg-slate-50"
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileInput}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    disabled={isProcessing}
                  />

                  <div className="flex flex-col items-center gap-6">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg">
                      <Upload className="h-10 w-10 text-white" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl font-semibold text-slate-900">
                        {isProcessing ? "Processing..." : "Drop files here"}
                      </h3>
                      <p className="text-slate-600">or click to browse</p>
                    </div>

                    <div className="flex items-center gap-6 text-sm text-slate-500">
                      <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full">
                        <FileText className="h-4 w-4 text-red-500" />
                        <span>PDF</span>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full">
                        <File className="h-4 w-4 text-blue-500" />
                        <span>DOCX</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Upload Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>Support for PDF and DOCX files with automatic conversion</CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Drag & Drop Editing</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>Add form fields, text, and signatures anywhere on your document</CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">E-Signatures</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>Sign documents digitally or upload signature images</CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="h-screen flex bg-white rounded-2xl shadow-xl overflow-hidden">
            <ElementSidebar onElementDragStart={handleElementDragStart} />

            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{uploadedFile.name}</h2>
                  <p className="text-slate-600">Drag elements onto your document</p>
                </div>
                <Button variant="outline" onClick={resetUpload} className="shadow-sm bg-transparent">
                  Upload New File
                </Button>
              </div>

              <div className="flex-1 bg-slate-50">
                <PDFViewer
                  file={uploadedFile}
                  onPageClick={handlePageClick}
                  draggedElement={draggedElement}
                  onElementDragEnd={handleElementDragEnd}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
