import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { Customer, Offer, OfferStatus } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Check, X, Receipt, FileDown, Pencil, Link2, CheckCheck } from 'lucide-react'
import { downloadPdf } from '@/shared/utils/download'
import { formatDate } from '@/shared/utils/format'
import { ItemsEditor, type ItemForm } from '@/features/shared/ItemsEditor'
import { YouTrackImport } from '@/features/shared/YouTrackImport'
import { DocumentTemplateSelect } from '@/features/shared/DocumentTemplateSelect'
import { DocumentListControls } from '@/features/shared/DocumentListControls'
import { SortableHead, type SortableColumn } from '@/features/shared/SortableHead'

const statusLabels: Record<OfferStatus, string> = {
  draft: 'Entwurf',
  verschickt: 'Verschickt',
  angenommen: 'Angenommen',
  abgelehnt: 'Abgelehnt',
  storniert: 'Storniert',
}

const statusColors: Record<OfferStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  verschickt: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  angenommen: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  abgelehnt: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  storniert: 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
}

const statusOptions = [
  { value: 'all', label: 'Alle Status', className: 'bg-muted text-muted-foreground' },
  ...Object.entries(statusLabels).map(([value, label]) => ({
    value,
    label,
    className: statusColors[value as OfferStatus],
  })),
]

interface OfferForm {
  customer_id: string
  date: string
  period: string
  document_template_id: string
  custom_fields: Record<string, string>
  items: ItemForm[]
}

const emptyForm: OfferForm = {
  customer_id: '',
  date: new Date().toISOString().split('T')[0],
  period: '',
  document_template_id: '',
  custom_fields: {},
  items: [{ description: '', quantity: '1', unit_price: '' }],
}

function offerToForm(offer: Offer): OfferForm {
  return {
    customer_id: String(offer.customer_id),
    date: offer.date,
    period: offer.period ?? '',
    document_template_id: offer.document_template_id ? String(offer.document_template_id) : '',
    custom_fields: offer.custom_fields ?? {},
    items:
      offer.items && offer.items.length > 0
        ? offer.items.map((item) => ({
            description: item.description,
            quantity: String(item.quantity),
            unit_price: String(item.unit_price),
          }))
        : [{ description: '', quantity: String(offer.hours || '1'), unit_price: String(offer.hourly_rate || '') }],
  }
}

function buildPayload(form: OfferForm) {
  return {
    customer_id: Number(form.customer_id),
    date: form.date,
    period: form.period || null,
    document_template_id: form.document_template_id ? Number(form.document_template_id) : null,
    custom_fields: form.custom_fields,
    items: form.items.map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    })),
  }
}

export function OffersPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Offer | null>(null)
  const [showYouTrack, setShowYouTrack] = useState(false)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [form, setForm] = useState<OfferForm>(emptyForm)
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    customer: 'all',
    dateFrom: '',
    dateTo: '',
    sort: 'date_desc',
  })

  const { data: offers, isLoading } = useQuery<Offer[]>({
    queryKey: ['offers'],
    queryFn: async () => (await api.get('/offers')).data,
  })

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ['customers'],
    queryFn: async () => (await api.get('/customers')).data,
  })

  const selectedCustomer = customers?.find((c) => c.id === Number(form.customer_id))

  const handleSort = (key: SortableColumn) => {
    const asc = `${key}_asc`
    const desc = `${key}_desc`
    const next = filters.sort === asc ? desc : asc
    setFilters({ ...filters, sort: next })
  }

  const filteredOffers = useMemo(() => {
    let list = offers ?? []
    const query = filters.search.trim().toLowerCase()

    if (query) {
      list = list.filter((offer) =>
        [offer.number, offer.customer?.name, offer.customer?.kundennummer, offer.period]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query)),
      )
    }

    if (filters.status !== 'all') {
      list = list.filter((offer) => offer.status === filters.status)
    }

    if (filters.customer !== 'all') {
      list = list.filter((offer) => String(offer.customer_id) === filters.customer)
    }

    if (filters.dateFrom) {
      list = list.filter((offer) => offer.date >= filters.dateFrom)
    }

    if (filters.dateTo) {
      list = list.filter((offer) => offer.date <= filters.dateTo)
    }

    const sorted = [...list]
    switch (filters.sort) {
      case 'date_asc':
        sorted.sort((a, b) => a.date.localeCompare(b.date))
        break
      case 'number_asc':
        sorted.sort((a, b) => a.number.localeCompare(b.number, 'de'))
        break
      case 'number_desc':
        sorted.sort((a, b) => b.number.localeCompare(a.number, 'de'))
        break
      case 'amount_desc':
        sorted.sort((a, b) => Number(b.amount) - Number(a.amount))
        break
      case 'amount_asc':
        sorted.sort((a, b) => Number(a.amount) - Number(b.amount))
        break
      case 'customer_asc':
        sorted.sort((a, b) => (a.customer?.name ?? '').localeCompare(b.customer?.name ?? '', 'de'))
        break
      case 'customer_desc':
        sorted.sort((a, b) => (b.customer?.name ?? '').localeCompare(a.customer?.name ?? '', 'de'))
        break
      default:
        sorted.sort((a, b) => b.date.localeCompare(a.date))
    }

    return sorted
  }, [offers, filters])

  const saveMutation = useMutation({
    mutationFn: async (data: OfferForm) => {
      const payload = buildPayload(data)
      if (editing) {
        return api.patch(`/offers/${editing.id}`, payload)
      }
      return api.post('/offers', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers'] })
      setOpen(false)
      setEditing(null)
      setForm(emptyForm)
      setShowYouTrack(false)
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'accept' | 'reject' }) =>
      api.post(`/offers/${id}/${action}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['offers'] }),
  })

  const generateInvoiceMutation = useMutation({
    mutationFn: async (offerId: number) => api.post(`/offers/${offerId}/generate-invoice`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
    },
  })

  const shareMutation = useMutation({
    mutationFn: async (offerId: number) => (await api.post(`/offers/${offerId}/share`)).data as { token: string },
    onSuccess: async (data, offerId) => {
      const url = `${window.location.origin}/angebot/${data.token}`
      try {
        await navigator.clipboard.writeText(url)
        setCopiedId(offerId)
        setTimeout(() => setCopiedId(null), 2000)
      } catch {
        window.prompt('Angebotslink kopieren:', url)
      }
    },
  })

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowYouTrack(false)
    setOpen(true)
  }

  const openEdit = (offer: Offer) => {
    setEditing(offer)
    setForm(offerToForm(offer))
    setShowYouTrack(false)
    setOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  const formatCurrency = (value: string | number) =>
    new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Angebote</h1>
        <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setEditing(null); setForm(emptyForm) } }}>
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Neues Angebot
          </Button>
          <DialogContent className="max-h-[90vh] max-w-[calc(100%-2rem)] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>{editing ? `Angebot ${editing.number} bearbeiten` : 'Neues Angebot'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Kunde</Label>
                <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v ?? '' })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Kunde wählen" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers?.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.kundennummer} - {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Datum</Label>
                  <Input id="date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="period">Leistungszeitraum</Label>
                  <Input id="period" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder="z. B. 01.02. - 28.02.2026" />
                </div>
              </div>
              <DocumentTemplateSelect
                type="offer"
                value={form.document_template_id}
                customFields={form.custom_fields}
                onChange={(payload) => setForm({ ...form, ...payload })}
              />
              <div className="space-y-2">
                <Label>Positionen</Label>
                <ItemsEditor items={form.items} onChange={(items) => setForm({ ...form, items })} />
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowYouTrack(!showYouTrack)}
                >
                  {showYouTrack ? 'YouTrack-Import ausblenden' : 'YouTrack-Tickets importieren'}
                </Button>
                {showYouTrack && (
                  <YouTrackImport
                    customer={selectedCustomer}
                    onImport={(items) => setForm({ ...form, items: [...form.items, ...items] })}
                  />
                )}
              </div>
              <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Speichern...' : 'Speichern'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DocumentListControls
        search={filters.search}
        onSearchChange={(search) => setFilters({ ...filters, search })}
        status={filters.status}
        onStatusChange={(status) => setFilters({ ...filters, status })}
        statusOptions={statusOptions}
        customerId={filters.customer}
        onCustomerChange={(customer) => setFilters({ ...filters, customer })}
        customers={customers}
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onDateFromChange={(dateFrom) => setFilters({ ...filters, dateFrom })}
        onDateToChange={(dateTo) => setFilters({ ...filters, dateTo })}
      />

      <Card>
        <CardHeader>
          <CardTitle>Angebotsliste</CardTitle>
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
                  <SortableHead label="Nummer" sortKey="number" sort={filters.sort} onSort={handleSort} />
                  <SortableHead label="Datum" sortKey="date" sort={filters.sort} onSort={handleSort} />
                  <SortableHead label="Kunde" sortKey="customer" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Positionen</TableHead>
                  <SortableHead label="Betrag" sortKey="amount" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOffers.map((offer) => (
                  <TableRow key={offer.id}>
                    <TableCell className="font-medium">{offer.number}</TableCell>
                    <TableCell>{formatDate(offer.date)}</TableCell>
                    <TableCell>{offer.customer?.name ?? '-'}</TableCell>
                    <TableCell>{offer.items?.length ?? '-'}</TableCell>
                    <TableCell>{formatCurrency(offer.amount)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[offer.status]}>{statusLabels[offer.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          title="PDF"
                          onClick={() => downloadPdf(`/offers/${offer.id}/pdf`, `angebot-${offer.number}.pdf`)}
                        >
                          <FileDown className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Bearbeiten"
                          onClick={() => openEdit(offer)}
                          disabled={offer.status === 'storniert'}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          title={copiedId === offer.id ? 'Link kopiert' : 'Angebotslink kopieren'}
                          onClick={() => shareMutation.mutate(offer.id)}
                          disabled={shareMutation.isPending || ['angenommen', 'abgelehnt', 'storniert'].includes(offer.status)}
                        >
                          {copiedId === offer.id ? <CheckCheck className="h-4 w-4 text-green-600" /> : <Link2 className="h-4 w-4" />}
                        </Button>
                        {offer.status === 'verschickt' && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: offer.id, action: 'accept' })}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: offer.id, action: 'reject' })}>
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {offer.status === 'angenommen' && (
                          <Button size="sm" variant="outline" onClick={() => generateInvoiceMutation.mutate(offer.id)}>
                            <Receipt className="mr-1 h-4 w-4" />
                            Rechnung
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredOffers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      Keine Angebote gefunden.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
