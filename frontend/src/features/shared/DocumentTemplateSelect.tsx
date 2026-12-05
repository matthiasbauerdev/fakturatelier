import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { DocumentTemplate, TemplateAppliesTo, TemplateField } from '@/shared/types'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface DocumentTemplateSelectProps {
  type: Extract<TemplateAppliesTo, 'offer' | 'invoice'>
  value: string
  customFields: Record<string, string>
  onChange: (payload: { document_template_id: string; custom_fields: Record<string, string> }) => void
}

export function DocumentTemplateSelect({ type, value, customFields, onChange }: DocumentTemplateSelectProps) {
  const { data: templates } = useQuery<DocumentTemplate[]>({
    queryKey: ['document-templates'],
    queryFn: async () => (await api.get('/document-templates')).data,
  })

  const applicable = (templates ?? []).filter((template) => template.applies_to === type || template.applies_to === 'both')
  const selected = applicable.find((template) => String(template.id) === value)
  const fields = selected?.fields ?? []

  const handleTemplateChange = (nextValue: string | null) => {
    if (!nextValue || nextValue === 'none') {
      onChange({ document_template_id: '', custom_fields: {} })
      return
    }

    const template = applicable.find((item) => String(item.id) === nextValue)
    const nextFields = template?.fields ?? []
    const nextCustomFields = Object.fromEntries(
      nextFields.map((field) => [field.key, customFields[field.key] ?? '']),
    )

    onChange({ document_template_id: nextValue, custom_fields: nextCustomFields })
  }

  const updateCustomField = (key: string, fieldValue: string) => {
    onChange({
      document_template_id: value,
      custom_fields: { ...customFields, [key]: fieldValue },
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Dokumentenvorlage</Label>
        <Select value={value || 'none'} onValueChange={(v) => handleTemplateChange(v ?? 'none')}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Standardlayout verwenden" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Standardlayout verwenden</SelectItem>
            {applicable.map((template) => (
              <SelectItem key={template.id} value={String(template.id)}>
                {template.name}
                {template.is_default ? ' (Standard)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {fields.length > 0 && (
        <div className="space-y-3 rounded-md border p-3">
          <p className="text-sm font-medium">Zusätzliche Felder</p>
          {fields.map((field: TemplateField) => (
            <div key={field.key} className="space-y-1">
              <Label htmlFor={`cf-${field.key}`}>{field.label}</Label>
              {field.type === 'textarea' ? (
                <Textarea
                  id={`cf-${field.key}`}
                  rows={2}
                  value={customFields[field.key] ?? ''}
                  onChange={(e) => updateCustomField(field.key, e.target.value)}
                />
              ) : (
                <Input
                  id={`cf-${field.key}`}
                  type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
                  step={field.type === 'number' ? 'any' : undefined}
                  value={customFields[field.key] ?? ''}
                  onChange={(e) => updateCustomField(field.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
