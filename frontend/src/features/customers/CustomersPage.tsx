import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { Customer } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Trash2 } from 'lucide-react'

interface RateForm {
  label: string
  rate: string
}

const emptyForm = {
  kundennummer: '',
  name: '',
  contact: '',
  notes: '',
  rates: [{ label: 'Standard', rate: '' }] as RateForm[],
}

type CustomerPayload = {
  kundennummer: string
  name: string
  contact: string
  notes: string
  hourly_rate: number
  tiered_rates: { label: string; rate: number }[]
}

export function CustomersPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { data: customers, isLoading } = useQuery<Customer[]>({
    queryKey: ['customers'],
    queryFn: async () => (await api.get('/customers')).data,
  })

  const createMutation = useMutation({
    mutationFn: async (data: CustomerPayload) => api.post('/customers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setOpen(false)
      setForm(emptyForm)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const rates = form.rates
      .filter((r) => r.label.trim() !== '' && r.rate !== '')
      .map((r) => ({ label: r.label.trim(), rate: Number(r.rate) }))

    createMutation.mutate({
      kundennummer: form.kundennummer,
      name: form.name,
      contact: form.contact,
      notes: form.notes,
      hourly_rate: rates.length > 0 ? rates[0].rate : 0,
      tiered_rates: rates,
    })
  }

  const addRate = () => {
    setForm({ ...form, rates: [...form.rates, { label: '', rate: '' }] })
  }

  const removeRate = (index: number) => {
    setForm({ ...form, rates: form.rates.filter((_, i) => i !== index) })
  }

  const updateRate = (index: number, field: keyof RateForm, value: string) => {
    const updated = [...form.rates]
    updated[index] = { ...updated[index], [field]: value }
    setForm({ ...form, rates: updated })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kunden</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" />
            Neuer Kunde
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neuer Kunde</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="kundennummer">Kundennummer</Label>
                  <Input id="kundennummer" value={form.kundennummer} onChange={(e) => setForm({ ...form, kundennummer: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact">Kontakt</Label>
                <Input id="contact" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Stundensätze</Label>
                <div className="space-y-2">
                  {form.rates.map((rate, index) => (
                    <div key={index} className="flex items-end gap-2">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">Bezeichnung</Label>
                        <Input
                          value={rate.label}
                          onChange={(e) => updateRate(index, 'label', e.target.value)}
                          placeholder="z. B. Standard"
                        />
                      </div>
                      <div className="w-32 space-y-1">
                        <Label className="text-xs">Satz (€)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={rate.rate}
                          onChange={(e) => updateRate(index, 'rate', e.target.value)}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRate(index)}
                        disabled={form.rates.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addRate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Satz hinzufügen
                </Button>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notizen</Label>
                <Textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Speichern...' : 'Speichern'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kundenliste</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nummer</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Kontakt</TableHead>
                  <TableHead>Stundensatz</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers?.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>{customer.kundennummer}</TableCell>
                    <TableCell>{customer.name}</TableCell>
                    <TableCell>{customer.contact ?? '-'}</TableCell>
                    <TableCell>
                      {customer.tiered_rates && customer.tiered_rates.length > 0
                        ? customer.tiered_rates.map((r) => `${r.label}: ${Number(r.rate).toFixed(2)} €`).join(', ')
                        : `${Number(customer.hourly_rate).toFixed(2)} €`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
