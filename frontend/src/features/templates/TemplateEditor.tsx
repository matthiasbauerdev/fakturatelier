import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { DocumentTemplate, TemplateAppliesTo, TemplateField, TemplateFieldType, TemplateLayoutBlock } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2, Upload } from 'lucide-react'
import { LayoutEditor } from './LayoutEditor'

const defaultLayout: TemplateLayoutBlock[] = [
  { id: 'logo', type: 'image', source: 'logo', x: 10, y: 10, w: 40, h: 20 },
  { id: 'company', type: 'company', x: 120, y: 10, w: 80, h: 30 },
  { id: 'title', type: 'title', x: 10, y: 45, w: 190, h: 15 },
  { id: 'meta', type: 'meta', x: 10, y: 65, w: 190, h: 20 },
  { id: 'customer', type: 'customer', x: 10, y: 90, w: 90, h: 30 },
  { id: 'custom_fields', type: 'custom_fields', x: 110, y: 90, w: 90, h: 35 },
  { id: 'items', type: 'items', x: 10, y: 130, w: 190, h: 115 },
  { id: 'footer', type: 'image', source: 'footer', x: 10, y: 270, w: 190, h: 20 },
]

interface TemplateEditorProps {
  template: DocumentTemplate | null
  onSaved: () => void
}

const fieldTypes: Array<{ value: TemplateFieldType; label: string }> = [
  { value: 'text', label: 'Text' },
  { value: 'textarea', label: 'Textbereich' },
  { value: 'date', label: 'Datum' },
  { value: 'number', label: 'Zahl' },
]

const assetLabels = [
  { key: 'logo_path', label: 'Logo', asset: 'logo' },
  { key: 'header_image_path', label: 'Kopfzeile', asset: 'header' },
  { key: 'footer_image_path', label: 'Fußzeile', asset: 'footer' },
] as const

export function TemplateEditor({ template, onSaved }: TemplateEditorProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(template?.name ?? '')
  const [appliesTo, setAppliesTo] = useState<TemplateAppliesTo>(template?.applies_to ?? 'both')
  const [isDefault, setIsDefault] = useState(template?.is_default ?? false)
  const [fields, setFields] = useState<TemplateField[]>(template?.fields ?? [])
  const [layout, setLayout] = useState<TemplateLayoutBlock[]>(template?.layout ?? defaultLayout)
  const [assetFiles, setAssetFiles] = useState<Record<string, File | null>>({})

  useEffect(() => {
    setName(template?.name ?? '')
    setAppliesTo(template?.applies_to ?? 'both')
    setIsDefault(template?.is_default ?? false)
    setFields(template?.fields ?? [])
    setLayout(template?.layout ?? defaultLayout)
    setAssetFiles({})
  }, [template])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = { name, applies_to: appliesTo, is_default: isDefault, fields, layout }
      if (template) {
        return api.put(`/document-templates/${template.id}`, payload)
      }
      return api.post('/document-templates', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-templates'] })
      onSaved()
    },
  })

  const uploadMutation = useMutation({
    mutationFn: async ({ asset, file }: { asset: string; file: File }) => {
      const formData = new FormData()
      formData.append('asset', asset)
      formData.append('file', file)
      return api.post(`/document-templates/${template?.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-templates'] })
      setAssetFiles({})
    },
  })

  const addField = () => {
    setFields([...fields, { key: `field_${Date.now()}`, label: '', type: 'text' }])
  }

  const updateField = (index: number, patch: Partial<TemplateField>) => {
    setFields(fields.map((field, i) => (i === index ? { ...field, ...patch } : field)))
  }

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index))
  }

  const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace('/api', '')
  const imageUrl = (path: string | null | undefined) => (path ? `${apiBase}/storage/${path}` : null)

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="template-name">Name</Label>
          <Input id="template-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Standard Angebot" />
        </div>
        <div className="space-y-2">
          <Label>Verwendung</Label>
          <Select value={appliesTo} onValueChange={(v) => setAppliesTo((v ?? 'both') as TemplateAppliesTo)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="offer">Angebote</SelectItem>
              <SelectItem value="invoice">Rechnungen</SelectItem>
              <SelectItem value="both">Beide</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={isDefault} onCheckedChange={(checked) => setIsDefault(Boolean(checked))} />
        Als Standardvorlage verwenden
      </label>

      <section className="space-y-3 rounded-md border p-3">
        <h3 className="text-sm font-semibold">Zusatzfelder</h3>
          {fields.map((field, index) => (
            <div key={index} className="grid gap-2 rounded-md border p-3 md:grid-cols-[1fr_1fr_160px_40px]">
              <Input value={field.key} onChange={(e) => updateField(index, { key: e.target.value })} placeholder="Schlüssel (z. B. projektnummer)" />
              <Input value={field.label} onChange={(e) => updateField(index, { label: e.target.value })} placeholder="Bezeichnung" />
              <Select value={field.type} onValueChange={(v) => updateField(index, { type: (v ?? 'text') as TemplateFieldType })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fieldTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon" onClick={() => removeField(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addField}>
            <Plus className="mr-2 h-4 w-4" />
            Feld hinzufügen
          </Button>
      </section>

      <section className="space-y-4 rounded-md border p-3">
        <h3 className="text-sm font-semibold">Bilder</h3>
          {!template ? (
            <p className="text-sm text-muted-foreground">Speichere die Vorlage zuerst, um Bilder hochzuladen.</p>
          ) : (
            assetLabels.map((asset) => {
              const path = template[asset.key as keyof DocumentTemplate] as string | null
              const url = imageUrl(path)
              const file = assetFiles[asset.asset]
              return (
                <div key={asset.asset} className="grid gap-3 rounded-md border p-3 md:grid-cols-[140px_1fr_auto]">
                  <div className="flex h-20 items-center justify-center rounded border bg-muted/40">
                    {url ? <img src={url} alt={asset.label} className="max-h-16 max-w-full object-contain" /> : <span className="text-xs text-muted-foreground">Kein Bild</span>}
                  </div>
                  <div className="space-y-2">
                    <Label>{asset.label}</Label>
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      onChange={(e) => setAssetFiles({ ...assetFiles, [asset.asset]: e.target.files?.[0] ?? null })}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!file || uploadMutation.isPending}
                      onClick={() => file && uploadMutation.mutate({ asset: asset.asset, file })}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Hochladen
                    </Button>
                  </div>
                </div>
              )
            })
          )}
      </section>

      <section className="space-y-3 rounded-md border p-3">
        <h3 className="text-sm font-semibold">Layout</h3>
        <LayoutEditor value={layout} onChange={setLayout} />
      </section>

      <div className="flex justify-end">
        <Button type="button" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !name.trim()}>
          {saveMutation.isPending ? 'Speichern...' : template ? 'Vorlage speichern' : 'Vorlage erstellen'}
        </Button>
      </div>
    </div>
  )
}
