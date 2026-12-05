import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { CatalogItem, TextTemplate } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Plus, Trash2, FileText, Package } from 'lucide-react'

export interface ItemForm {
  description: string
  quantity: string
  unit_price: string
}

interface ItemsEditorProps {
  items: ItemForm[]
  onChange: (items: ItemForm[]) => void
}

export function ItemsEditor({ items, onChange }: ItemsEditorProps) {
  const { data: catalogItems } = useQuery<CatalogItem[]>({
    queryKey: ['catalog-items'],
    queryFn: async () => (await api.get('/catalog-items')).data,
  })

  const { data: textTemplates } = useQuery<TextTemplate[]>({
    queryKey: ['text-templates'],
    queryFn: async () => (await api.get('/text-templates')).data,
  })

  const addItem = () => {
    onChange([...items, { description: '', quantity: '1', unit_price: '' }])
  }

  const addFromCatalog = (id: string | null) => {
    const catalogItem = catalogItems?.find((item) => String(item.id) === id)
    if (!catalogItem) return
    onChange([
      ...items,
      {
        description: catalogItem.description,
        quantity: '1',
        unit_price: String(catalogItem.unit_price),
      },
    ])
  }

  const applyTextTemplate = (index: number, templateId: string | null) => {
    const template = textTemplates?.find((item) => String(item.id) === templateId)
    if (!template) return
    const updated = [...items]
    updated[index] = { ...updated[index], description: template.content }
    onChange(updated)
  }

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof ItemForm, value: string) => {
    const updated = [...items]
    updated[index] = { ...updated[index], [field]: value }
    onChange(updated)
  }

  const total = items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0), 0)

  return (
    <div className="space-y-3">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Beschreibung</TableHead>
              <TableHead className="w-24">Menge</TableHead>
              <TableHead className="w-32">Einzelpreis (€)</TableHead>
              <TableHead className="w-32">Betrag</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item, index) => (
              <TableRow key={index}>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      placeholder="z. B. Beratung"
                    />
                    {(textTemplates?.length ?? 0) > 0 && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                          title="Textbaustein einfügen"
                        >
                          <FileText className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="max-h-64 overflow-y-auto">
                          {textTemplates?.map((template) => (
                            <DropdownMenuItem
                              key={template.id}
                              onClick={() => applyTextTemplate(index, String(template.id))}
                            >
                              {template.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  {(Number(item.quantity || 0) * Number(item.unit_price || 0)).toFixed(2)} €
                </TableCell>
                <TableCell>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="mr-2 h-4 w-4" />
            Position hinzufügen
          </Button>
          {(catalogItems?.length ?? 0) > 0 && (
            <Select onValueChange={(v) => addFromCatalog(v == null ? null : String(v))}>
              <SelectTrigger className="h-8 w-52">
                <Package className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Aus Katalog" />
              </SelectTrigger>
              <SelectContent>
                {catalogItems?.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.description} ({Number(item.unit_price).toFixed(2)} €)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="text-sm font-semibold">
          Gesamt: {total.toFixed(2)} €
        </div>
      </div>
    </div>
  )
}
