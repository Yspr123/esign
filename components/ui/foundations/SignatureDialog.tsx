"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload, Trash2, PenTool } from "lucide-react"


interface SignatureDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (signatureData: string, signatureType: "draw" | "upload" | "type", fontFamily?: string) => void
  currentSignature?: string
  currentType?: "draw" | "upload" | "type"
  currentFont?: string
}

const SIGNATURE_FONTS = [
  { value: "cursive", label: "Cursive" },
  { value: "Dancing Script", label: "Dancing Script" },
  { value: "Great Vibes", label: "Great Vibes" },
  { value: "Pacifico", label: "Pacifico" },
  { value: "Satisfy", label: "Satisfy" },
]

export function SignatureDialog({
  isOpen,
  onClose,
  onSave,
  currentSignature,
  currentType,
  currentFont,
}: SignatureDialogProps) {
  const [activeTab, setActiveTab] = useState<"draw" | "upload" | "type">(currentType || "draw")
  const [isDrawing, setIsDrawing] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [typedSignature, setTypedSignature] = useState("")
  const [selectedFont, setSelectedFont] = useState(currentFont || "cursive")
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (isOpen && currentSignature) {
      if (currentType === "type") {
        setTypedSignature(currentSignature)
        setActiveTab("type")
      } else if (currentSignature.startsWith("data:image")) {
        setUploadedImage(currentSignature)
        setActiveTab("upload")
      }
    }
  }, [isOpen, currentSignature, currentType])

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.beginPath()
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file.",
        variant: "destructive",
      })
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      setUploadedImage(result)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    if (activeTab === "draw") {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const isEmpty = imageData.data.every((pixel) => pixel === 0)

      if (isEmpty) {
        toast({
          title: "Empty signature",
          description: "Please draw your signature before saving.",
          variant: "destructive",
        })
        return
      }

      const signatureData = canvas.toDataURL()
      onSave(signatureData, "draw")
    } else if (activeTab === "upload" && uploadedImage) {
      onSave(uploadedImage, "upload")
    } else if (activeTab === "type" && typedSignature.trim()) {
      onSave(typedSignature.trim(), "type", selectedFont)
    }

    onClose()
  }

  const setupCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.strokeStyle = "#000000"
    ctx.lineWidth = 2
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
  }

  useEffect(() => {
    if (isOpen) {
      setupCanvas()
    }
  }, [isOpen])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="h-5 w-5" />
            Add Your Signature
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "draw" | "upload" | "type")}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="draw">Draw</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="draw" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">Draw your signature</p>
                    <Button variant="outline" size="sm" onClick={clearCanvas}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                  <div className="border-2 border-dashed border-border rounded-lg p-4 bg-background">
                    <canvas
                      ref={canvasRef}
                      width={500}
                      height={150}
                      className="w-full h-32 border border-border rounded cursor-crosshair bg-white"
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="type" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">Type your signature</p>

                  <div className="space-y-3">
                    <Input
                      placeholder="Enter your name"
                      value={typedSignature}
                      onChange={(e) => setTypedSignature(e.target.value)}
                      className="text-lg"
                    />

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Font Style</label>
                      <Select value={selectedFont} onValueChange={setSelectedFont}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SIGNATURE_FONTS.map((font) => (
                            <SelectItem key={font.value} value={font.value}>
                              <span style={{ fontFamily: font.value }}>{font.label}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {typedSignature && (
                      <div className="border border-border rounded-lg p-4 bg-white">
                        <div className="text-2xl text-center" style={{ fontFamily: selectedFont }}>
                          {typedSignature}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">Upload signature image</p>

                  {!uploadedImage ? (
                    <div className="border-2 border-dashed border-border rounded-lg p-8 text-center relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">Click to upload</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="border border-border rounded-lg p-4 bg-white">
                        <img
                          src={uploadedImage || "/placeholder.svg"}
                          alt="Uploaded signature"
                          className="max-w-full h-auto max-h-32 mx-auto"
                        />
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setUploadedImage(null)} className="w-full">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={(activeTab === "upload" && !uploadedImage) || (activeTab === "type" && !typedSignature.trim())}
          >
            Save Signature
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}