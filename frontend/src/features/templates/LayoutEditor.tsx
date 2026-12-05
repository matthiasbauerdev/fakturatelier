import { useRef, useState } from 'react'
import type { TemplateLayoutBlock } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Copy, Plus, Trash2 } from 'lucide-react'

const PAGE_W = 210
const PAGE_H = 297

const blockLabels: Record<TemplateLayoutBlock['type'], string> = {
  image: 'Bild',
  company: 'Firmendaten',
  title: 'Titel',
  meta: 'Metadaten',
  customer: 'Kunde',
  items: 'Positionen',
  custom_fields: 'Zusatzfelder',
  text: 'Freitext',
}

const palette: Array<{ type: TemplateLayoutBlock['type']; label: string; source?: TemplateLayoutBlock['source']; w: number; h: number }> = [
  { type: 'image', label: 'Logo', source: 'logo', w: 40, h: 20 },
  { type: 'image', label: 'Kopfzeile', source: 'header', w: 190, h: 25 },
  { type: 'image', label: 'Fußzeile', source: 'footer', w: 190, h: 20 },
  { type: 'company', label: 'Firmendaten', w: 80, h: 30 },
  { type: 'title', label: 'Titel', w: 190, h: 15 },
  { type: 'meta', label: 'Metadaten', w: 190, h: 25 },
  { type: 'customer', label: 'Kunde', w: 90, h: 30 },
  { type: 'items', label: 'Positionen', w: 190, h: 120 },
  { type: 'custom_fields', label: 'Zusatzfelder', w: 90, h: 35 },
  { type: 'text', label: 'Freitext', w: 90, h: 20 },
]

interface LayoutEditorProps {
  value: TemplateLayoutBlock[]
  onChange: (blocks: TemplateLayoutBlock[]) => void
}

export function LayoutEditor({ value, onChange }: LayoutEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const blocks = value ?? []
  const selected = blocks.find((block) => block.id === selectedId) ?? null

  const updateBlock = (id: string, patch: Partial<TemplateLayoutBlock>) => {
    onChange(blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)))
  }

  const addBlock = (item: (typeof palette)[number]) => {
    const block: TemplateLayoutBlock = {
      id: `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: item.type,
      x: 10,
      y: Math.min(250, 10 + blocks.length * 8),
      w: item.w,
      h: item.h,
      ...(item.source ? { source: item.source } : {}),
      ...(item.type === 'text' ? { content: '' } : {}),
    }
    onChange([...blocks, block])
    setSelectedId(block.id)
  }

  const removeBlock = (id: string) => {
    onChange(blocks.filter((block) => block.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const duplicateBlock = (id: string) => {
    const block = blocks.find((item) => item.id === id)
    if (!block) return
    const copy: TemplateLayoutBlock = {
      ...block,
      id: `${block.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x: Math.min(PAGE_W - block.w, block.x + 5),
      y: Math.min(PAGE_H - block.h, block.y + 5),
    }
    onChange([...blocks, copy])
    setSelectedId(copy.id)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    const canvas = canvasRef.current
    if (!id || !canvas) return

    const block = blocks.find((item) => item.id === id)
    if (!block) return

    const rect = canvas.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * PAGE_W
    const y = ((event.clientY - rect.top) / rect.height) * PAGE_H

    updateBlock(id, {
      x: Math.max(0, Math.min(PAGE_W - block.w, x - block.w / 2)),
      y: Math.max(0, Math.min(PAGE_H - block.h, y - block.h / 2)),
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {palette.map((item) => (
          <Button key={`${item.type}-${item.source ?? 'default'}`} type="button" variant="outline" size="sm" onClick={() => addBlock(item)}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {item.label}
          </Button>
        ))}
      </div>

      <div
        ref={canvasRef}
        className="relative aspect-[210/297] w-full overflow-hidden rounded-md border bg-white shadow-sm"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        {blocks.map((block) => {
          const isSelected = block.id === selectedId
          const label = block.type === 'image' && block.source ? `${blockLabels.image}: ${block.source}` : blockLabels[block.type]
          return (
            <div
              key={block.id}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', block.id)
                event.dataTransfer.effectAllowed = 'move'
              }}
              onClick={() => setSelectedId(block.id)}
              className={`absolute cursor-move rounded border bg-background/80 p-1 text-[10px] leading-tight ${
                isSelected ? 'border-primary ring-2 ring-primary/40' : 'border-border'
              }`}
              style={{
                left: `${(block.x / PAGE_W) * 100}%`,
                top: `${(block.y / PAGE_H) * 100}%`,
                width: `${(block.w / PAGE_W) * 100}%`,
                height: `${(block.h / PAGE_H) * 100}%`,
              }}
            >
              <div className="font-medium text-foreground">{label}</div>
              {block.type === 'text' && <div className="truncate text-muted-foreground">{block.content || 'Text'}</div>}
            </div>
          )
        })}
      </div>

      {selected && (
        <div className="grid gap-3 rounded-md border p-3 md:grid-cols-2">
          <div className="space-y-1">
            <Label>Block</Label>
            <Input value={blockLabels[selected.type]} disabled />
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => duplicateBlock(selected.id)}>
              <Copy className="mr-1 h-3.5 w-3.5" />
              Duplizieren
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => removeBlock(selected.id)}>
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Entfernen
            </Button>
          </div>
          {selected.type === 'image' && (
            <div className="space-y-1 md:col-span-2">
              <Label>Bildquelle</Label>
              <Select value={selected.source ?? 'logo'} onValueChange={(v) => updateBlock(selected.id, { source: (v ?? 'logo') as TemplateLayoutBlock['source'] })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="logo">Logo</SelectItem>
                  <SelectItem value="header">Kopfzeile</SelectItem>
                  <SelectItem value="footer">Fußzeile</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {selected.type === 'text' && (
            <div className="space-y-1 md:col-span-2">
              <Label>Text</Label>
              <Textarea
                rows={3}
                value={selected.content ?? ''}
                onChange={(e) => updateBlock(selected.id, { content: e.target.value })}
              />
            </div>
          )}
          <div className="grid grid-cols-4 gap-2 md:col-span-2">
            {(['x', 'y', 'w', 'h'] as const).map((key) => (
              <div key={key} className="space-y-1">
                <Label className="text-xs uppercase">{key} (mm)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={selected[key]}
                  onChange={(e) => updateBlock(selected.id, { [key]: Number(e.target.value) })}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
