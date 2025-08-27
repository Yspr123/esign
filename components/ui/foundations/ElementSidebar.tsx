"use client"

import type React from "react"
import { Type, Mail, PenTool } from "lucide-react"

export interface ElementType {
  id: string
  type: "text" | "email" | "signature"
  label: string
  icon: React.ReactNode
}

const ELEMENT_TYPES: ElementType[] = [
  {
    id: "text",
    type: "text",
    label: "Text Field",
    icon: <Type className="h-4 w-4" />,
  },
  {
    id: "email",
    type: "email",
    label: "Email Field",
    icon: <Mail className="h-4 w-4" />,
  },
  {
    id: "signature",
    type: "signature",
    label: "Signature",
    icon: <PenTool className="h-4 w-4" />,
  },
]

interface ElementSidebarProps {
  onElementDragStart: (elementType: ElementType) => void
}

export function ElementSidebar({ onElementDragStart }: ElementSidebarProps) {
  const handleDragStart = (e: React.DragEvent, elementType: ElementType) => {
    console.log("[v0] Starting drag for element:", elementType.type)
    e.dataTransfer.setData("application/json", JSON.stringify(elementType))
    e.dataTransfer.effectAllowed = "copy"
    onElementDragStart(elementType)
  }

  return (
    <div className="w-56 border-r border-border/50 bg-background/95 backdrop-blur-sm">
      <div className="p-4 border-b border-border/50">
        <h3 className="font-semibold text-sm">Form Elements</h3>
        <p className="text-xs text-muted-foreground mt-1">Drag to document</p>
      </div>
      <div className="p-3 space-y-2">
        {ELEMENT_TYPES.map((elementType) => (
          <div
            key={elementType.id}
            className="flex items-center gap-2 p-3 rounded-md border border-border/50 bg-card/50 hover:bg-accent/50 cursor-grab active:cursor-grabbing transition-colors text-sm"
            draggable
            onDragStart={(e) => handleDragStart(e, elementType)}
          >
            {elementType.icon}
            {elementType.label}
          </div>
        ))}
      </div>
    </div>
  )
}