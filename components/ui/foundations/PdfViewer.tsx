"use client"

import type React from "react"
import { useState, useCallback, useEffect } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, Download } from "lucide-react"

import { DocumentElement, type DocumentElementData } from "./DcoumentElement"
import type { ElementType } from "./ElementSidebar"

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`

interface PDFViewerProps {
  file: File & { dataUrl?: string }
  onPageClick?: (pageNumber: number, x: number, y: number) => void
  draggedElement?: ElementType | null
  onElementDragEnd?: () => void
}

export function PDFViewer({ file, onPageClick, draggedElement, onElementDragEnd }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState<number>(1)
  const [scale, setScale] = useState<number>(1.0)
  const [rotation, setRotation] = useState<number>(0)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [elements, setElements] = useState<DocumentElementData[]>([])
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null)
  const [isDownloading, setIsDownloading] = useState<boolean>(false)
//   const { toast } = useToast()

  useEffect(() => {
    console.log("[v0] PDF.js worker configured:", pdfjs.GlobalWorkerOptions.workerSrc)
  }, [])

  const onDocumentLoadSuccess = useCallback(
    ({ numPages }: { numPages: number }) => {
      console.log("[v0] PDF loaded successfully with", numPages, "pages")
      setNumPages(numPages)
      setIsLoading(false)
      toast({
        title: "PDF loaded successfully",
        description: `Document has ${numPages} page${numPages > 1 ? "s" : ""}.`,
      })
    },
    [toast],
  )

  const onDocumentLoadError = useCallback(
    (error: Error) => {
      console.error("[v0] PDF load error:", error)
      setIsLoading(false)
      toast({
        title: "Failed to load PDF",
        description: "There was an error loading your document. Please try uploading again.",
        variant: "destructive",
      })
    },
    [toast],
  )

  const onDocumentLoadStart = useCallback(() => {
    console.log("[v0] PDF loading started")
    setIsLoading(true)
  }, [])

  const goToPrevPage = useCallback(() => {
    setPageNumber((prev) => Math.max(prev - 1, 1))
  }, [])

  const goToNextPage = useCallback(() => {
    setPageNumber((prev) => Math.min(prev + 1, numPages))
  }, [numPages])

  const zoomIn = useCallback(() => {
    setScale((prev) => Math.min(prev + 0.2, 3.0))
  }, [])

  const zoomOut = useCallback(() => {
    setScale((prev) => Math.max(prev - 0.2, 0.5))
  }, [])

  const rotate = useCallback(() => {
    setRotation((prev) => (prev + 90) % 360)
  }, [])

  const downloadDocument = useCallback(async () => {
    setIsDownloading(true)

    try {
      // Dynamic import of pdf-lib to avoid SSR issues
      const { PDFDocument, rgb } = await import("pdf-lib")

      // Read the original PDF file
      const arrayBuffer = await file.arrayBuffer()
      const pdfDoc = await PDFDocument.load(arrayBuffer)
      const pages = pdfDoc.getPages()

      // Process each page and add elements
      for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
        const page = pages[pageIndex]
        const { width, height } = page.getSize()
        const pageElements = elements.filter((el) => el.pageNumber === pageIndex + 1)

        for (const element of pageElements) {
          // Convert coordinates (PDF coordinate system has origin at bottom-left)
          const x = element.x
          const y = height - element.y - element.height

          switch (element.type) {
            case "text":
            case "email":
              if (element.value) {
                const fontSize = element.fontSize || 14
                page.drawText(element.value, {
                  x,
                  y: y + element.height / 2,
                  size: fontSize,
                  color: rgb(0, 0, 0),
                })
              }
              break

            case "checkbox":
              // Draw checkbox
              page.drawRectangle({
                x,
                y,
                width: element.width,
                height: element.height,
                borderColor: rgb(0, 0, 0),
                borderWidth: 1,
              })

              // Draw checkmark if checked
              if (element.value === "true") {
                page.drawText("✓", {
                  x: x + 2,
                  y: y + 2,
                  size: element.height - 4,
                  color: rgb(0, 0, 0),
                })
              }
              break

            case "signature":
              if (element.signatureData) {
                try {
                  // Convert base64 image to bytes
                  const imageBytes = Uint8Array.from(atob(element.signatureData.split(",")[1]), (c) => c.charCodeAt(0))

                  let image
                  if (element.signatureData.includes("data:image/png")) {
                    image = await pdfDoc.embedPng(imageBytes)
                  } else {
                    image = await pdfDoc.embedJpg(imageBytes)
                  }

                  page.drawImage(image, {
                    x,
                    y,
                    width: element.width,
                    height: element.height,
                  })
                } catch (error) {
                  console.error("Error embedding signature image:", error)
                  // Fallback: draw text
                  page.drawText("Signed", {
                    x,
                    y: y + element.height / 2,
                    size: 10,
                    color: rgb(0, 0, 0),
                  })
                }
              }
              break
          }
        }
      }

      // Generate PDF bytes
      const pdfBytes = await pdfDoc.save()

      // Create download link
      const blob = new Blob([pdfBytes], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = file.name.replace(/\.[^/.]+$/, "_edited.pdf")
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: "Document downloaded",
        description: "Your edited document has been downloaded successfully.",
      })
    } catch (error) {
      console.error("Download error:", error)
      toast({
        title: "Download failed",
        description: "There was an error generating your document.",
        variant: "destructive",
      })
    } finally {
      setIsDownloading(false)
    }
  }, [file, elements, toast])

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()

      if (!draggedElement) return

      const rect = event.currentTarget.getBoundingClientRect()
      const x = (event.clientX - rect.left) / scale
      const y = (event.clientY - rect.top) / scale

      const getDefaultSize = (type: string) => {
        switch (type) {
          case "text":
          case "email":
            return { width: 200, height: 40 }
          case "signature":
            return { width: 180, height: 60 }
          default:
            return { width: 150, height: 30 }
        }
      }

      const defaultSize = getDefaultSize(draggedElement.type)

      const newElement: DocumentElementData = {
        id: `${draggedElement.type}-${Date.now()}`,
        type: draggedElement.type,
        x,
        y,
        width: defaultSize.width,
        height: defaultSize.height,
        pageNumber,
        fontSize: 14, // Added default font size
        placeholder:
          draggedElement.type === "text" ? "Enter text" : draggedElement.type === "email" ? "Enter email" : undefined,
      }

      setElements((prev) => [...prev, newElement])
      setSelectedElementId(newElement.id)
      onElementDragEnd?.()

      toast({
        title: "Element added",
        description: `${draggedElement.label} added to page ${pageNumber}.`,
      })
    },
    [draggedElement, scale, pageNumber, onElementDragEnd, toast],
  )

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }, [])

  const updateElement = useCallback((id: string, updates: Partial<DocumentElementData>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...updates } : el)))
  }, [])

  const deleteElement = useCallback((id: string) => {
    setElements((prev) => prev.filter((el) => el.id !== id))
    setSelectedElementId(null)
  }, [])

  const selectElement = useCallback((id: string) => {
    setSelectedElementId(id)
  }, [])

  const handlePageClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // Deselect elements when clicking on empty space
      if (event.target === event.currentTarget) {
        setSelectedElementId(null)
      }

      if (onPageClick) {
        const rect = event.currentTarget.getBoundingClientRect()
        const x = event.clientX - rect.left
        const y = event.clientY - rect.top
        onPageClick(pageNumber, x, y)
      }
    },
    [onPageClick, pageNumber],
  )

  const currentPageElements = elements.filter((el) => el.pageNumber === pageNumber)

  const pdfSource = (file as any).dataUrl || file

  return (
    <div className="flex flex-col h-full">
      {/* PDF Controls */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToPrevPage} disabled={pageNumber <= 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <span className="text-sm text-muted-foreground px-3">
            Page {pageNumber} of {numPages}
          </span>

          <Button variant="outline" size="sm" onClick={goToNextPage} disabled={pageNumber >= numPages}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={zoomOut} disabled={scale <= 0.5}>
            <ZoomOut className="h-4 w-4" />
          </Button>

          <span className="text-sm text-muted-foreground px-2">{Math.round(scale * 100)}%</span>

          <Button variant="outline" size="sm" onClick={zoomIn} disabled={scale >= 3.0}>
            <ZoomIn className="h-4 w-4" />
          </Button>

          <Button variant="outline" size="sm" onClick={rotate}>
            <RotateCw className="h-4 w-4" />
          </Button>

          <Button onClick={downloadDocument} disabled={isDownloading} className="ml-2">
            <Download className="h-4 w-4 mr-2" />
            {isDownloading ? "Generating..." : "Download"}
          </Button>
        </div>
      </div>

      {/* PDF Document */}
      <div className="flex-1 overflow-auto bg-muted/30 p-4">
        <div className="flex justify-center">
          <Card className="shadow-lg">
            <CardContent className="p-0">
              <div className="relative" onDrop={handleDrop} onDragOver={handleDragOver} onClick={handlePageClick}>
                <Document
                  file={pdfSource}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading={
                    <div className="flex flex-col items-center justify-center h-96 w-full bg-white">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
                      <p className="text-sm text-muted-foreground">Loading PDF...</p>
                      <p className="text-xs text-muted-foreground mt-1">Please wait while we process your document</p>
                    </div>
                  }
                >
                  {numPages > 0 && (
                    <Page
                      pageNumber={pageNumber}
                      scale={scale}
                      rotate={rotation}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      className="shadow-sm"
                      loading={
                        <div className="flex items-center justify-center h-96 w-full bg-white">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                        </div>
                      }
                      onRenderSuccess={() => {
                        console.log("[v0] Page", pageNumber, "rendered successfully")
                      }}
                      onRenderError={(error) => {
                        console.error("[v0] Page render error:", error)
                        toast({
                          title: "Page render error",
                          description: "There was an error rendering this page. Please try refreshing.",
                          variant: "destructive",
                        })
                      }}
                    />
                  )}
                </Document>

                {!isLoading &&
                  currentPageElements.map((element) => (
                    <DocumentElement
                      key={element.id}
                      element={element}
                      isSelected={selectedElementId === element.id}
                      onUpdate={updateElement}
                      onDelete={deleteElement}
                      onSelect={selectElement}
                      scale={scale}
                    />
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}