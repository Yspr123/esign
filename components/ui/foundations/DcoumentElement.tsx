"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { X, Move } from "lucide-react"
import { cn } from "@/lib/utils"
import { SignatureDialog } from "./SignatureDialog"

export interface DocumentElementData {
  id: string
  type: "text" | "email" | "signature"
  x: number
  y: number
  width: number
  height: number
  pageNumber: number
  value?: string
  placeholder?: string
  signatureData?: string
  fontSize?: number
  signatureType?: "draw" | "upload" | "type" // Added signature type
  fontFamily?: string // Added font family for signatures
}

interface DocumentElementProps {
  element: DocumentElementData
  isSelected: boolean
  onUpdate: (id: string, updates: Partial<DocumentElementData>) => void
  onDelete: (id: string) => void
  onSelect: (id: string) => void
  scale: number
}

export function DocumentElement({ element, isSelected, onUpdate, onDelete, onSelect, scale }: DocumentElementProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [showSignatureDialog, setShowSignatureDialog] = useState(false)
  const elementRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains("drag-handle")) {
      e.preventDefault()
      console.log("[v0] Starting element drag for:", element.id)
      setIsDragging(true)
      setDragStart({
        x: e.clientX - element.x * scale,
        y: e.clientY - element.y * scale,
      })
      onSelect(element.id)
    }
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      const newX = (e.clientX - dragStart.x) / scale
      const newY = (e.clientY - dragStart.y) / scale
      console.log("[v0] Moving element to:", { x: newX, y: newY })
      onUpdate(element.id, { x: Math.max(0, newX), y: Math.max(0, newY) })
    } else if (isResizing) {
      const rect = elementRef.current?.parentElement?.getBoundingClientRect()
      if (rect) {
        const newWidth = Math.max(60, (e.clientX - rect.left - element.x * scale) / scale)
        const newHeight = Math.max(30, (e.clientY - rect.top - element.y * scale) / scale)
        onUpdate(element.id, { width: newWidth, height: newHeight })
      }
    }
  }

  const handleMouseUp = () => {
    if (isDragging) {
      console.log("[v0] Finished dragging element:", element.id)
    }
    setIsDragging(false)
    setIsResizing(false)
  }

  useEffect(() => {
    if (isDragging || isResizing) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
      return () => {
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }
    }
  }, [isDragging, isResizing, dragStart])

  const handleSignatureClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowSignatureDialog(true)
    onSelect(element.id)
  }

  const handleSignatureSave = (
    signatureData: string,
    signatureType: "draw" | "upload" | "type",
    fontFamily?: string,
  ) => {
    onUpdate(element.id, {
      signatureData,
      value: signatureType === "type" ? signatureData : "signed",
      signatureType,
      fontFamily,
    })
    setShowSignatureDialog(false)
  }

  const handleFontSizeChange = (delta: number) => {
    const currentFontSize = element.fontSize || 14
    const newFontSize = Math.max(8, Math.min(32, currentFontSize + delta))
    onUpdate(element.id, { fontSize: newFontSize })
  }

  const renderElementContent = () => {
    const fontSize = element.fontSize || 14

    switch (element.type) {
      case "text":
        return (
          <Input
            placeholder={element.placeholder || "Enter text"}
            value={element.value || ""}
            onChange={(e) => onUpdate(element.id, { value: e.target.value })}
            className="border-0 bg-transparent p-1 focus:ring-1 focus:ring-primary h-full"
            style={{ fontSize: `${fontSize}px` }}
          />
        )
      case "email":
        return (
          <Input
            type="email"
            placeholder={element.placeholder || "Enter email"}
            value={element.value || ""}
            onChange={(e) => onUpdate(element.id, { value: e.target.value })}
            className="border-0 bg-transparent p-1 focus:ring-1 focus:ring-primary h-full"
            style={{ fontSize: `${fontSize}px` }}
          />
        )
      case "signature":
        return (
          <div
            className="flex items-center justify-center h-full cursor-pointer hover:bg-primary/5 transition-colors rounded"
            onClick={handleSignatureClick}
            style={{ fontSize: `${Math.max(10, fontSize - 2)}px` }}
          >
            {element.signatureData ? (
              element.signatureType === "type" ? (
                <div
                  className="text-center w-full h-full flex items-center justify-center"
                  style={{
                    fontFamily: element.fontFamily || "cursive",
                    fontSize: `${fontSize}px`,
                  }}
                >
                  {element.signatureData}
                </div>
              ) : (
                <img
                  src={element.signatureData || "/placeholder.svg"}
                  alt="Signature"
                  className="max-w-full max-h-full object-contain"
                  draggable={false}
                />
              )
            ) : (
              <div className="text-muted-foreground border border-dashed border-muted-foreground/50 rounded p-2 w-full h-full flex items-center justify-center text-xs">
                Click to sign
              </div>
            )}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <>
      <div
        ref={elementRef}
        className={cn(
          "absolute border-2 cursor-move group",
          isSelected ? "border-primary bg-primary/5" : "border-transparent hover:border-primary/50",
          isDragging && "cursor-grabbing z-50",
        )}
        style={{
          left: element.x * scale,
          top: element.y * scale,
          width: element.width * scale,
          height: element.height * scale,
        }}
        onMouseDown={handleMouseDown}
        onClick={() => onSelect(element.id)}
      >
        {/* Font size controls */}
        {isSelected && (element.type === "text" || element.type === "email" || element.type === "signature") && (
          <div className="absolute -top-10 left-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background border rounded p-1">
            <Button
              size="sm"
              variant="outline"
              className="h-6 w-6 p-0 text-xs bg-transparent"
              onClick={(e) => {
                e.stopPropagation()
                handleFontSizeChange(-2)
              }}
            >
              A-
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-6 w-6 p-0 text-xs bg-transparent"
              onClick={(e) => {
                e.stopPropagation()
                handleFontSizeChange(2)
              }}
            >
              A+
            </Button>
          </div>
        )}

        {/* Delete button */}
        {isSelected && (
          <Button
            size="sm"
            variant="destructive"
            className="absolute -top-8 -right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(element.id)
            }}
          >
            <X className="h-3 w-3" />
          </Button>
        )}

        {/* Drag handle */}
        {isSelected && (
          <div className="drag-handle absolute -top-8 -left-2 h-6 w-6 bg-primary text-primary-foreground rounded flex items-center justify-center cursor-grab opacity-0 group-hover:opacity-100 transition-opacity">
            <Move className="h-3 w-3" />
          </div>
        )}

        {/* Element content */}
        <div className="w-full h-full">{renderElementContent()}</div>

        {/* Resize handles */}
        {isSelected && (
          <div
            className="absolute -bottom-1 -right-1 w-3 h-3 bg-primary cursor-se-resize"
            onMouseDown={(e) => {
              e.stopPropagation()
              setIsResizing(true)
            }}
          />
        )}
      </div>

      {element.type === "signature" && (
        <SignatureDialog
          isOpen={showSignatureDialog}
          onClose={() => setShowSignatureDialog(false)}
          onSave={handleSignatureSave}
          currentSignature={element.signatureData}
          currentType={element.signatureType}
          currentFont={element.fontFamily}
        />
      )}
    </>
  )
}