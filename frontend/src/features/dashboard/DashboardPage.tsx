import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { DashboardSummary } from '@/shared/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '@/shared/utils/format'

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))
}

const offerStatusLabels: Record<string, string> = {
  draft: 'Entwurf',
  verschickt: 'Verschickt',
  angenommen: 'Angenommen',
  abgelehnt: 'Abgelehnt',
  storniert: 'Storniert',
}

const invoiceStatusLabels: Record<string, string> = {
  vorbereitet: 'Vorbereitet',
  verschickt: 'Verschickt',
  bezahlt: 'Bezahlt',
  storniert: 'Storniert',
}

export function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardSummary>({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data,
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }

  const offerStatuses = ['draft', 'verschickt', 'angenommen', 'abgelehnt', 'storniert']
  const invoiceStatuses = ['vorbereitet', 'verschickt', 'bezahlt', 'storniert']
  const receivables = data?.receivables
  const receivableItems = receivables?.items ?? []
  const overdueItems = receivableItems.filter((item) => item.overdue_days > 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Angebote</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {offerStatuses.map((status) => {
              const item = data?.offers?.[status]
              if (!item || item.count === 0) return null
              return (
                <div key={status} className="flex justify-between text-sm">
                  <span>{offerStatusLabels[status] ?? status}</span>
                  <span>
                    {item?.count ?? 0} · {formatCurrency(item?.total ?? 0)}
                  </span>
                </div>
              )
            })}
            {offerStatuses.every((s) => (data?.offers?.[s]?.count ?? 0) === 0) && (
              <p className="text-sm text-muted-foreground">Noch keine Angebote.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Rechnungen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {invoiceStatuses.map((status) => {
              const item = data?.invoices?.[status]
              if (!item || item.count === 0) return null
              return (
                <div key={status} className="flex justify-between text-sm">
                  <span>{invoiceStatusLabels[status] ?? status}</span>
                  <span>
                    {item?.count ?? 0} · {formatCurrency(item?.total ?? 0)}
                  </span>
                </div>
              )
            })}
            {invoiceStatuses.every((s) => (data?.invoices?.[s]?.count ?? 0) === 0) && (
              <p className="text-sm text-muted-foreground">Noch keine Rechnungen.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            Offene Posten
            {receivables && receivables.total > 0 && (
              <span className="text-base font-normal text-muted-foreground">
                {formatCurrency(receivables.total)} offen
              </span>
            )}
          </CardTitle>
          {receivableItems.length > 0 && (
            <Link to="/invoices" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              Alle Rechnungen <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {receivableItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Keine offenen Forderungen.</p>
          ) : (
            <div className="space-y-2">
              {receivableItems.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-md border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{item.number}</span>
                      <span className="truncate text-muted-foreground">
                        {item.customer_name ?? item.customer_kundennummer ?? ''}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      fällig {formatDate(item.due_date)}
                      {item.overdue_days > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 text-destructive">
                          <AlertTriangle className="h-3 w-3" />
                          {item.overdue_days} Tage überfällig
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-medium">{formatCurrency(item.remaining)}</span>
                </div>
              ))}
              {receivableItems.length > 10 && (
                <p className="text-xs text-muted-foreground">
                  … und {receivableItems.length - 10} weitere offene Posten.
                </p>
              )}
              {overdueItems.length > 0 && (
                <p className="pt-1 text-xs text-destructive">
                  {overdueItems.length} überfällige Rechnung{overdueItems.length === 1 ? '' : 'en'} mit{' '}
                  {formatCurrency(overdueItems.reduce((sum, item) => sum + item.remaining, 0))}.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
