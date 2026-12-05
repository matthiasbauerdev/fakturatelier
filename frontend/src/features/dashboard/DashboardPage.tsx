import { useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { DashboardSummary } from '@/shared/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))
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

  const offerStatuses = ['draft', 'verschickt', 'angenommen', 'abgelehnt']
  const invoiceStatuses = ['vorbereitet', 'verschickt', 'bezahlt']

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
              return (
                <div key={status} className="flex justify-between text-sm">
                  <span className="capitalize">{status}</span>
                  <span>
                    {item?.count ?? 0} · {formatCurrency(item?.total ?? 0)}
                  </span>
                </div>
              )
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Rechnungen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {invoiceStatuses.map((status) => {
              const item = data?.invoices?.[status]
              return (
                <div key={status} className="flex justify-between text-sm">
                  <span className="capitalize">{status}</span>
                  <span>
                    {item?.count ?? 0} · {formatCurrency(item?.total ?? 0)}
                  </span>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
