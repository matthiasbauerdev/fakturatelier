import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { Customer, Invoice, InvoiceStatus } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, FileDown } from 'lucide-react'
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
}

const statusColors: Record<InvoiceStatus, string> = {
  vorbereitet: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  verschickt: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  bezahlt: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
}

const statusOptions = [
  { value: 'all', label: 'Alle Status', className: 'bg-muted text-muted-foreground' },
  ...Object.entries(statusLabels).map(([value, label]) => ({
    value,
    label,
    className: statusColors[value as InvoiceStatus],
  })),
]


const emptyForm = {
  customer_id: '',
  date: new Date().toISOString().split('T')[0],
  document_template_id: '',
  custom_fields: {} as Record<string, string>,
  items: [{ description: '', quantity: '1', unit_price: '' }] as ItemForm[],
}

export function InvoicesPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [showYouTrack, setShowYouTrack] = useState(false)
  const [form, setForm] = useState(emptyForm)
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
        [invoice.number, invoice.customer?.name, invoice.customer?.kundennummer, invoice.offer?.number]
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

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) =>
      api.post('/invoices', {
        ...data,
        customer_id: Number(data.customer_id),
        document_template_id: data.document_template_id ? Number(data.document_template_id) : null,
        custom_fields: data.custom_fields,
        items: data.items.map((item) => ({
          description: item.description,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      setOpen(false)
      setForm(emptyForm)
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: InvoiceStatus }) =>
      api.patch(`/invoices/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invoices'] }),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(form)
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
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" />
            Neue Rechnung
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neue Rechnung</DialogTitle>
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
              <div className="space-y-2">
                <Label htmlFor="date">Datum</Label>
                <Input id="date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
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
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Speichern...' : 'Speichern'}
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
                  <SortableHead label="Kunde" sortKey="customer" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Angebot</TableHead>
                  <TableHead>Positionen</TableHead>
                  <SortableHead label="Betrag" sortKey="amount" sort={filters.sort} onSort={handleSort} />
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.number}</TableCell>
                    <TableCell>{formatDate(invoice.date)}</TableCell>
                    <TableCell>{invoice.customer?.name ?? '-'}</TableCell>
                    <TableCell>{invoice.offer?.number ?? '-'}</TableCell>
                    <TableCell>{invoice.items?.length ?? '-'}</TableCell>
                    <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[invoice.status]}>{statusLabels[invoice.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => downloadPdf(`/invoices/${invoice.id}/pdf`, `rechnung-${invoice.number}.pdf`)}
                        >
                          <FileDown className="h-4 w-4" />
                        </Button>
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
                ))}
                {filteredInvoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      Keine Rechnungen gefunden.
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
