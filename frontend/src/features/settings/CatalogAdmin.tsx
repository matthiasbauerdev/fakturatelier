import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { CatalogItem, TextTemplate } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Trash2 } from 'lucide-react'

const formatCurrency = (value: string | number) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))

export function CatalogAdmin() {
  const queryClient = useQueryClient()
  const [itemDialog, setItemDialog] = useState<{ open: boolean; editing: CatalogItem | null }>({ open: false, editing: null })
  const [templateDialog, setTemplateDialog] = useState<{ open: boolean; editing: TextTemplate | null }>({ open: false, editing: null })
  const [itemForm, setItemForm] = useState({ description: '', unit: '', unit_price: '' })
  const [templateForm, setTemplateForm] = useState({ name: '', content: '' })

  const { data: items } = useQuery<CatalogItem[]>({
    queryKey: ['catalog-items'],
    queryFn: async () => (await api.get('/catalog-items')).data,
  })

  const { data: templates } = useQuery<TextTemplate[]>({
    queryKey: ['text-templates'],
    queryFn: async () => (await api.get('/text-templates')).data,
  })

  const saveItemMutation = useMutation({
    mutationFn: async (data: typeof itemForm) => {
      const payload = {
        description: data.description,
        unit: data.unit || null,
        unit_price: Number(data.unit_price),
      }
      if (itemDialog.editing) {
        return api.patch(`/catalog-items/${itemDialog.editing.id}`, payload)
      }
      return api.post('/catalog-items', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] })
      setItemDialog({ open: false, editing: null })
      setItemForm({ description: '', unit: '', unit_price: '' })
    },
  })

  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/catalog-items/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['catalog-items'] }),
  })

  const saveTemplateMutation = useMutation({
    mutationFn: async (data: typeof templateForm) => {
      if (templateDialog.editing) {
        return api.patch(`/text-templates/${templateDialog.editing.id}`, data)
      }
      return api.post('/text-templates', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['text-templates'] })
      setTemplateDialog({ open: false, editing: null })
      setTemplateForm({ name: '', content: '' })
    },
  })

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/text-templates/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['text-templates'] }),
  })

  const openItemCreate = () => {
    setItemForm({ description: '', unit: '', unit_price: '' })
    setItemDialog({ open: true, editing: null })
  }

  const openItemEdit = (item: CatalogItem) => {
    setItemForm({
      description: item.description,
      unit: item.unit ?? '',
      unit_price: String(item.unit_price),
    })
    setItemDialog({ open: true, editing: item })
  }

  const openTemplateCreate = () => {
    setTemplateForm({ name: '', content: '' })
    setTemplateDialog({ open: true, editing: null })
  }

  const openTemplateEdit = (template: TextTemplate) => {
    setTemplateForm({ name: template.name, content: template.content })
    setTemplateDialog({ open: true, editing: template })
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Artikel-/Leistungskatalog</CardTitle>
          <Button size="sm" onClick={openItemCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Neuer Eintrag
          </Button>
        </CardHeader>
        <CardContent>
          {(items?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">
              Noch keine Katalogeinträge. Einträge können beim Erstellen von Angeboten und Rechnungen als Position übernommen werden.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bezeichnung</TableHead>
                  <TableHead>Einheit</TableHead>
                  <TableHead>Preis</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.description}</TableCell>
                    <TableCell>{item.unit ?? '-'}</TableCell>
                    <TableCell>{formatCurrency(item.unit_price)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => openItemEdit(item)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteItemMutation.mutate(item.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Textbausteine</CardTitle>
          <Button size="sm" onClick={openTemplateCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Neuer Baustein
          </Button>
        </CardHeader>
        <CardContent>
          {(templates?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">
              Noch keine Textbausteine. Bausteine können in Angebots- und Rechnungspositionen eingefügt werden.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Inhalt</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates?.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell className="max-w-md truncate">{template.content}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => openTemplateEdit(template)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteTemplateMutation.mutate(template.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={itemDialog.open} onOpenChange={(open) => setItemDialog({ ...itemDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{itemDialog.editing ? 'Katalogeintrag bearbeiten' : 'Neuer Katalogeintrag'}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveItemMutation.mutate(itemForm)
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="cat-desc">Bezeichnung</Label>
              <Input id="cat-desc" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cat-unit">Einheit (optional)</Label>
                <Input id="cat-unit" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} placeholder="Std., Stk., Std" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-price">Preis (€)</Label>
                <Input id="cat-price" type="number" step="0.01" min="0" value={itemForm.unit_price} onChange={(e) => setItemForm({ ...itemForm, unit_price: e.target.value })} required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={saveItemMutation.isPending}>
              {saveItemMutation.isPending ? 'Speichern...' : 'Speichern'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={templateDialog.open} onOpenChange={(open) => setTemplateDialog({ ...templateDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{templateDialog.editing ? 'Textbaustein bearbeiten' : 'Neuer Textbaustein'}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveTemplateMutation.mutate(templateForm)
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="tpl-name">Name</Label>
              <Input id="tpl-name" value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tpl-content">Inhalt</Label>
              <Textarea
                id="tpl-content"
                rows={6}
                value={templateForm.content}
                onChange={(e) => setTemplateForm({ ...templateForm, content: e.target.value })}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={saveTemplateMutation.isPending}>
              {saveTemplateMutation.isPending ? 'Speichern...' : 'Speichern'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
