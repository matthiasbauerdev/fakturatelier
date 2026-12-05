import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { Customer, Invoice, InvoicePayment, InvoiceStatus } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, FileDown, Pencil, Banknote, Ban } from 'lucide-react'
import { downloadPdf } from '@/shared/utils/download'
import { formatDate } from '@/shared/utils/format'
import { ItemsEditor, type ItemForm } from '@/features/shared/ItemsEditor'
import { YouTrackImport } from '@/features/shared/YouTrackImport'
import { DocumentTemplateSelect } from '@/features/shared/DocumentTemplateSelect'
import { DocumentListControls } from '@/features/shared/DocumentListControls'
import { SortableHead, type SortableColumn } from '@/features/shared/SortableHead'

const statusLabels: Record<InvoiceStatus, string> = {
  vorbereitet: 'Vorbereitet',
  verschickt: 'Verschickt',
  bezahlt: 'Bezahlt',
  storniert: 'Storniert',
}

const statusColors: Record<InvoiceStatus, string> = {
  vorbereitet: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  verschickt: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  bezahlt: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  storniert: 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
}

const statusOptions = [
  { value: 'all', label: 'Alle Status', className: 'bg-muted text-muted-foreground' },
  ...Object.entries(statusLabels).map(([value, label]) => ({
    value,
    label,
    className: statusColors[value as InvoiceStatus],
  })),
]

interface InvoiceForm {
  customer_id: string
  date: string
  due_date: string
  document_template_id: string
  custom_fields: Record<string, string>
  items: ItemForm[]
}

const emptyForm: InvoiceForm = {
  customer_id: '',
  date: new Date().toISOString().split('T')[0],
  due_date: '',
  document_template_id: '',
  custom_fields: {},
  items: [{ description: '', quantity: '1', unit_price: '' }],
}

function invoiceToForm(invoice: Invoice): InvoiceForm {
  return {
    customer_id: String(invoice.customer_id),
    date: invoice.date,
    due_date: invoice.due_date ?? '',
    document_template_id: invoice.document_template_id ? String(invoice.document_template_id) : '',
    custom_fields: invoice.custom_fields ?? {},
    items:
      invoice.items && invoice.items.length > 0
        ? invoice.items.map((item) => ({
            description: item.description,
            quantity: String(item.quantity),
            unit_price: String(item.unit_price),
          }))
        : [{ description: '', quantity: String(invoice.hours || '1'), unit_price: String(invoice.hourly_rate || '') }],
  }
}

function buildPayload(form: InvoiceForm) {
  return {
    customer_id: Number(form.customer_id),
    date: form.date,
    due_date: form.due_date || null,
    document_template_id: form.document_template_id ? Number(form.document_template_id) : null,
    custom_fields: form.custom_fields,
    items: form.items.map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    })),
  }
}

function paidSum(invoice: Invoice): number {
  return (invoice.payments ?? []).reduce((sum, payment) => sum + Number(payment.amount), 0)
}

export function InvoicesPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Invoice | null>(null)
  const [showYouTrack, setShowYouTrack] = useState(false)
  const [form, setForm] = useState<InvoiceForm>(emptyForm)
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null)
  const [stornoInvoice, setStornoInvoice] = useState<Invoice | null>(null)
  const [stornoReason, setStornoReason] = useState('')
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    customer: 'all',
    dateFrom: '',
    dateTo: '',
    sort: 'date_desc',
  })

  const { data: invoices, isLoading } = useQuery<Invoice[]>({
    queryKey: ['invoices'],
    queryFn: async () => (await api.get('/invoices')).data,
  })

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ['customers'],
    queryFn: async () => (await api.get('/customers')).data,
  })

  const selectedCustomer = customers?.find((c) => c.id === Number(form.customer_id))

  const handleSort = (key: SortableColumn) => {
    const asc = `${key}_asc`
    const next = filters.sort === asc ? `${key}_desc` : asc
    setFilters({ ...filters, sort: next })
  }

  const filteredInvoices = useMemo(() => {
    let list = invoices ?? []
    const query = filters.search.trim().toLowerCase()

    if (query) {
      list = list.filter((invoice) =>
        [invoice.number, invoice.customer?.name, invoice.customer?.kundennummer, invoice.offer?.number, invoice.stornoOf?.number]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query)),
      )
    }

    if (filters.status !== 'all') {
      list = list.filter((invoice) => invoice.status === filters.status)
    }

    if (filters.customer !== 'all') {
      list = list.filter((invoice) => String(invoice.customer_id) === filters.customer)
    }

    if (filters.dateFrom) {
      list = list.filter((invoice) => invoice.date >= filters.dateFrom)
    }

    if (filters.dateTo) {
      list = list.filter((invoice) => invoice.date <= filters.dateTo)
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
  }, [invoices, filters])

  const saveMutation = useMutation({
    mutationFn: async (data: InvoiceForm) => {
      const payload = buildPayload(data)
      if (editing) {
        return api.patch(`/invoices/${editing.id}`, payload)
      }
      return api.post('/invoices', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      setOpen(false)
      setEditing(null)
      setForm(emptyForm)
      setShowYouTrack(false)
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: InvoiceStatus }) =>
      api.patch(`/invoices/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invoices'] }),
  })

  const stornoMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) =>
      api.post(`/invoices/${id}/storno`, { reason: reason || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setStornoInvoice(null)
      setStornoReason('')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowYouTrack(false)
    setOpen(true)
  }

  const openEdit = (invoice: Invoice) => {
    setEditing(invoice)
    setForm(invoiceToForm(invoice))
    setShowYouTrack(false)
    setOpen(true)
  }

  const formatCurrency = (value: string | number) =>
    new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))

  const nextStatus = (status: InvoiceStatus): InvoiceStatus | null => {
    if (status === 'vorbereitet') return 'verschickt'
    if (status === 'verschickt') return 'bezahlt'
    return null
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rechnungen</h1>
        <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setEditing(null); setForm(emptyForm) } }}>
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Neue Rechnung
          </Button>
          <DialogContent className="max-h-[90vh] max-w-[calc(100%-2rem)] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>{editing ? `Rechnung ${editing.number} bearbeiten` : 'Neue Rechnung'}</DialogTitle>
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
                  <Label htmlFor="due_date">Fällig am</Label>
                  <Input id="due_date" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <DocumentTemplateSelect
                type="invoice"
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
          <CardTitle>Rechnungsliste</CardTitle>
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
                  <TableHead>Fällig</TableHead>
                  <SortableHead label="Kunde" sortKey="customer" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Angebot</TableHead>
                  <TableHead>Positionen</TableHead>
                  <SortableHead label="Betrag" sortKey="amount" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => {
                  const paid = paidSum(invoice)
                  const remaining = Number(invoice.amount) - paid
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">
                        {invoice.number}
                        {invoice.stornoOf && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            Storno zu {invoice.stornoOf.number}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(invoice.date)}</TableCell>
                      <TableCell>{invoice.due_date ? formatDate(invoice.due_date) : '-'}</TableCell>
                      <TableCell>{invoice.customer?.name ?? '-'}</TableCell>
                      <TableCell>{invoice.offer?.number ?? '-'}</TableCell>
                      <TableCell>{invoice.items?.length ?? '-'}</TableCell>
                      <TableCell>
                        {formatCurrency(invoice.amount)}
                        {paid > 0 && invoice.status !== 'storniert' && (
                          <span className="block text-xs text-muted-foreground">
                            Offen: {formatCurrency(Math.max(remaining, 0))}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[invoice.status]}>{statusLabels[invoice.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            title="PDF"
                            onClick={() => downloadPdf(`/invoices/${invoice.id}/pdf`, `rechnung-${invoice.number}.pdf`)}
                          >
                            <FileDown className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Bearbeiten"
                            onClick={() => openEdit(invoice)}
                            disabled={invoice.status === 'storniert'}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {invoice.status !== 'storniert' && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Zahlungen"
                                onClick={() => setPaymentInvoice(invoice)}
                              >
                                <Banknote className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Stornieren"
                                onClick={() => setStornoInvoice(invoice)}
                              >
                                <Ban className="h-4 w-4 text-destructive" />
                              </Button>
                            </>
                          )}
                          {nextStatus(invoice.status) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => statusMutation.mutate({ id: invoice.id, status: nextStatus(invoice.status)! })}
                            >
                              {statusLabels[nextStatus(invoice.status)!]}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {filteredInvoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      Keine Rechnungen gefunden.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PaymentDialog
        invoice={paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        onChanged={() => queryClient.invalidateQueries({ queryKey: ['invoices'] })}
      />

      <Dialog open={stornoInvoice !== null} onOpenChange={(next) => { if (!next) { setStornoInvoice(null); setStornoReason('') } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rechnung {stornoInvoice?.number} stornieren</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Es wird ein Stornobeleg mit negativen Beträgen erstellt und die Rechnung als „Storniert" markiert (GoBD-konform, Original bleibt erhalten).
            </p>
            <div className="space-y-2">
              <Label htmlFor="storno-reason">Grund (optional)</Label>
              <Input
                id="storno-reason"
                value={stornoReason}
                onChange={(e) => setStornoReason(e.target.value)}
                placeholder="z. B. Falsche Position"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setStornoInvoice(null); setStornoReason('') }}>
                Abbrechen
              </Button>
              <Button
                variant="destructive"
                disabled={stornoMutation.isPending}
                onClick={() => stornoInvoice && stornoMutation.mutate({ id: stornoInvoice.id, reason: stornoReason })}
              >
                {stornoMutation.isPending ? 'Speichern...' : 'Stornobeleg erstellen'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface PaymentDialogProps {
  invoice: Invoice | null
  onClose: () => void
  onChanged: () => void
}

function PaymentDialog({ invoice, onClose, onChanged }: PaymentDialogProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const addMutation = useMutation({
    mutationFn: async () =>
      api.post(`/invoices/${invoice!.id}/payments`, {
        date,
        amount: Number(amount),
        note: note || null,
      }),
    onSuccess: () => {
      setAmount('')
      setNote('')
      onChanged()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (paymentId: number) =>
      api.delete(`/invoices/${invoice!.id}/payments/${paymentId}`),
    onSuccess: () => onChanged(),
  })

  if (!invoice) return null

  const payments = invoice.payments ?? []
  const paid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  const remaining = Math.max(Number(invoice.amount) - paid, 0)
  const formatCurrency = (value: number | string) =>
    new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))

  return (
    <Dialog open={invoice !== null} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Zahlungen – Rechnung {invoice.number}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex justify-between text-sm">
            <span>Rechnungsbetrag</span>
            <span className="font-medium">{formatCurrency(invoice.amount)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Bereits bezahlt</span>
            <span className="font-medium">{formatCurrency(paid)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Offen</span>
            <span className="font-semibold">{formatCurrency(remaining)}</span>
          </div>

          {payments.length > 0 && (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Datum</TableHead>
                    <TableHead>Notiz</TableHead>
                    <TableHead className="text-right">Betrag</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment: InvoicePayment) => (
                    <TableRow key={payment.id}>
                      <TableCell>{formatDate(payment.date)}</TableCell>
                      <TableCell>{payment.note ?? '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(payment.amount)}</TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(payment.id)}
                        >
                          <Ban className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {invoice.status !== 'storniert' && remaining > 0 && (
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-sm font-medium">Zahlung erfassen</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="pay-date">Datum</Label>
                  <Input id="pay-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pay-amount">Betrag (€)</Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={remaining}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={remaining.toFixed(2)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-note">Notiz (optional)</Label>
                <Input id="pay-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Überweisung" />
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={addMutation.isPending || !amount || Number(amount) <= 0}
                onClick={() => addMutation.mutate()}
              >
                {addMutation.isPending ? 'Speichern...' : 'Zahlung speichern'}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
