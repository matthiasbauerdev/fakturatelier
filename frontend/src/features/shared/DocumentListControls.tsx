import { useState } from 'react'
import type { Customer } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChevronDown, ChevronUp, Filter } from 'lucide-react'

export interface FilterOption {
  value: string
  label: string
  className?: string
}

interface DocumentListControlsProps {
  search: string
  onSearchChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  statusOptions: FilterOption[]
  customerId: string
  onCustomerChange: (value: string) => void
  customers?: Customer[]
  dateFrom: string
  dateTo: string
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
}

export function DocumentListControls({
  search,
  onSearchChange,
  status,
  onStatusChange,
  statusOptions,
  customerId,
  onCustomerChange,
  customers,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
}: DocumentListControlsProps) {
  const [open, setOpen] = useState(false)

  const customerOptions: FilterOption[] = [
    { value: 'all', label: 'Alle Kunden' },
    ...(customers ?? []).map((customer) => ({
      value: String(customer.id),
      label: `${customer.kundennummer} ${customer.name}`,
    })),
  ]

  const activeCount = [
    search.trim() !== '',
    status !== 'all',
    customerId !== 'all',
    dateFrom !== '',
    dateTo !== '',
  ].filter(Boolean).length

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
      >
        <span className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filter
          {activeCount > 0 && <span className="text-muted-foreground">({activeCount})</span>}
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="space-y-3 rounded-md border p-3">
          <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
            <div className="space-y-1">
              <Label htmlFor="doc-search">Suche</Label>
              <Input
                id="doc-search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Nummer, Kunde, Zeitraum ..."
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="doc-date-from">Datum von</Label>
              <Input id="doc-date-from" type="date" value={dateFrom} onChange={(e) => onDateFromChange(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="doc-date-to">Datum bis</Label>
              <Input id="doc-date-to" type="date" value={dateTo} onChange={(e) => onDateToChange(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Status</Label>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pt-2 pb-1">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onStatusChange(option.value)}
                  className={`inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all ${
                    option.className ?? 'bg-muted text-muted-foreground'
                  } ${status === option.value ? 'ring-2 ring-foreground/40' : 'opacity-80 hover:opacity-100'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <Label>Kunde</Label>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
              {customerOptions.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={customerId === option.value ? 'default' : 'outline'}
                  className="shrink-0 whitespace-nowrap"
                  onClick={() => onCustomerChange(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
