import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { DonutItem } from './components/StatusDonut'
import type { StatisticsResponse, StatusAggregate } from '@/shared/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { MonthlyRevenueChart, type ChartSeries } from './components/MonthlyRevenueChart'
import { StatusDonut } from './components/StatusDonut'
import { formatCurrency, formatHours } from '@/shared/utils/format'

const offerStatusMeta: Record<string, { label: string; color: string }> = {
  draft: { label: 'Entwurf', color: '#94a3b8' },
  verschickt: { label: 'Verschickt', color: '#3b82f6' },
  angenommen: { label: 'Angenommen', color: '#22c55e' },
  abgelehnt: { label: 'Abgelehnt', color: '#ef4444' },
  storniert: { label: 'Storniert', color: '#64748b' },
}

const invoiceStatusMeta: Record<string, { label: string; color: string }> = {
  vorbereitet: { label: 'Vorbereitet', color: '#f59e0b' },
  verschickt: { label: 'Verschickt', color: '#3b82f6' },
  bezahlt: { label: 'Bezahlt', color: '#22c55e' },
  storniert: { label: 'Storniert', color: '#64748b' },
}

const revenueSeries: ChartSeries[] = [
  { key: 'invoicesAmount', label: 'Rechnungen', color: '#3b82f6' },
  { key: 'paidAmount', label: 'Bezahlt', color: '#22c55e' },
]

const offerSeries: ChartSeries[] = [
  { key: 'offersAmount', label: 'Angebotsvolumen', color: '#8b5cf6' },
]

function toDonutItems(statuses: Record<string, StatusAggregate>, meta: Record<string, { label: string; color: string }>): DonutItem[] {
  return Object.entries(statuses).map(([status, aggregate]) => ({
    label: meta[status]?.label ?? status,
    value: aggregate.total,
    color: meta[status]?.color ?? '#64748b',
  }))
}

export function StatisticsPage() {
  const [months, setMonths] = useState(12)

  const { data, isLoading } = useQuery<StatisticsResponse>({
    queryKey: ['statistics', months],
    queryFn: async () => (await api.get('/statistics', { params: { months } })).data,
  })

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    )
  }

  const { summary } = data
  const invoiceDonut = toDonutItems(summary.invoiceStatuses, invoiceStatusMeta)
  const offerDonut = toDonutItems(summary.offerStatuses, offerStatusMeta)
  const maxCustomerRevenue = Math.max(1, ...data.topCustomers.map((customer) => Number(customer.invoicesAmount)))

  const kpis = [
    { label: 'Umsatz (bezahlt)', value: formatCurrency(summary.invoices.paidAmount) },
    { label: 'Offene Forderungen', value: formatCurrency(summary.receivables.openAmount) },
    { label: 'Angebotsvolumen', value: formatCurrency(summary.offers.amount) },
    { label: 'Rechnungsvolumen', value: formatCurrency(summary.invoices.amount) },
    { label: 'Abschlussquote', value: `${Number(summary.conversion.rate).toFixed(1)} %` },
    { label: 'Aktive Kunden', value: String(summary.activeCustomers) },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Statistik</h1>
          <p className="text-sm text-muted-foreground">
            {new Date(`${data.range.from}T00:00:00`).toLocaleDateString('de-DE')} bis{' '}
            {new Date(`${data.range.to}T00:00:00`).toLocaleDateString('de-DE')}
          </p>
        </div>
        <Select value={String(months)} onValueChange={(value) => setMonths(Number(value ?? 12))}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Zeitraum" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="6">Letzte 6 Monate</SelectItem>
            <SelectItem value="12">Letzte 12 Monate</SelectItem>
            <SelectItem value="24">Letzte 24 Monate</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <Card key={kpi.label} size="sm">
            <CardContent className="space-y-1">
              <p className="text-sm text-muted-foreground">{kpi.label}</p>
              <p className="text-2xl font-semibold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Umsatz pro Monat</CardTitle>
            <CardDescription>Rechnungsvolumen im Vergleich zu bezahlten Beträgen</CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyRevenueChart data={data.monthly} series={revenueSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Angebotsvolumen</CardTitle>
            <CardDescription>Summe der Angebote pro Monat</CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyRevenueChart data={data.monthly} series={offerSeries} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Rechnungsstatus</CardTitle>
            <CardDescription>Verteilung nach Rechnungsbetrag</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusDonut items={invoiceDonut} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Angebotsstatus</CardTitle>
            <CardDescription>Verteilung nach Angebotsbetrag</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusDonut items={offerDonut} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top-Kunden</CardTitle>
            <CardDescription>Nach Rechnungsumsatz im Zeitraum</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topCustomers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Keine Kundendaten im Zeitraum.</p>
            ) : (
              <div className="space-y-4">
                {data.topCustomers.slice(0, 8).map((customer) => {
                  const width = (Number(customer.invoicesAmount) / maxCustomerRevenue) * 100
                  return (
                    <div key={customer.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium">
                          {customer.kundennummer} · {customer.name}
                        </span>
                        <span className="shrink-0 font-medium">{formatCurrency(customer.invoicesAmount)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {customer.invoicesCount} Rechnungen · {formatHours(customer.hours)}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
