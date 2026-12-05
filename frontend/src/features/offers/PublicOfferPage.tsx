import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import api from '@/shared/api/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Check, X, Loader2 } from 'lucide-react'
import { formatDate } from '@/shared/utils/format'

interface PublicOfferItem {
  description: string
  quantity: string | number
  unit_price: string | number
  amount: string | number
}

interface PublicOffer {
  number: string
  date: string
  period?: string | null
  amount: string | number
  status: 'draft' | 'verschickt' | 'angenommen' | 'abgelehnt' | 'storniert'
  customer_name?: string | null
  workspace?: {
    name?: string | null
    address?: string | null
    vat_id?: string | null
    email?: string | null
    phone?: string | null
  } | null
  items: PublicOfferItem[]
}

const statusLabels: Record<PublicOffer['status'], string> = {
  draft: 'Entwurf',
  verschickt: 'Offen',
  angenommen: 'Angenommen',
  abgelehnt: 'Abgelehnt',
  storniert: 'Storniert',
}

const formatCurrency = (value: string | number) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(value))

export function PublicOfferPage() {
  const { token } = useParams<{ token: string }>()
  const [decision, setDecision] = useState<'angenommen' | 'abgelehnt' | null>(null)
  const [responded, setResponded] = useState(false)

  const { data: offer, isLoading, isError } = useQuery<PublicOffer>({
    queryKey: ['public-offer', token],
    queryFn: async () => (await api.get(`/public/offers/${token}`)).data,
    retry: false,
  })

  const respondMutation = useMutation({
    mutationFn: async (value: 'angenommen' | 'abgelehnt') =>
      api.post(`/public/offers/${token}/respond`, { decision: value }),
    onSuccess: (_res, value) => {
      setDecision(value)
      setResponded(true)
    },
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (isError || !offer) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-lg font-medium">Angebot nicht gefunden</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Der Link ist ungültig oder das Angebot wurde entfernt.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const effectiveStatus = responded ? decision : offer.status
  const canRespond = !responded && ['draft', 'verschickt'].includes(offer.status)

  return (
    <div className="min-h-screen bg-muted/30 py-10">
      <div className="mx-auto max-w-3xl space-y-6 px-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{offer.workspace?.name ?? 'Angebot'}</p>
            <h1 className="text-2xl font-bold">Angebot {offer.number}</h1>
          </div>
          <Badge variant="outline" className="text-sm">
            {statusLabels[effectiveStatus ?? offer.status]}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Angaben</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Angebotsdatum</span>
              <span>{formatDate(offer.date)}</span>
            </div>
            {offer.period && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Leistungszeitraum</span>
                <span>{offer.period}</span>
              </div>
            )}
            {offer.customer_name && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Für</span>
                <span>{offer.customer_name}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Positionen</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Beschreibung</th>
                  <th className="py-2 pr-4 text-right font-medium">Menge</th>
                  <th className="py-2 pr-4 text-right font-medium">Einzelpreis</th>
                  <th className="py-2 text-right font-medium">Betrag</th>
                </tr>
              </thead>
              <tbody>
                {offer.items.map((item, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 pr-4">{item.description}</td>
                    <td className="py-2 pr-4 text-right">{Number(item.quantity)}</td>
                    <td className="py-2 pr-4 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="py-2 text-right font-semibold">
                    Gesamtbetrag
                  </td>
                  <td className="py-2 text-right font-bold">{formatCurrency(offer.amount)}</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        {canRespond && (
          <Card>
            <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                className="sm:w-56"
                disabled={respondMutation.isPending}
                onClick={() => respondMutation.mutate('angenommen')}
              >
                {respondMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Check className="mr-2 h-4 w-4" />
                )}
                Angebot annehmen
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="sm:w-56"
                disabled={respondMutation.isPending}
                onClick={() => respondMutation.mutate('abgelehnt')}
              >
                <X className="mr-2 h-4 w-4" />
                Ablehnen
              </Button>
            </CardContent>
          </Card>
        )}

        {responded && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="font-medium">
                Vielen Dank! Sie haben das Angebot {decision === 'angenommen' ? 'angenommen' : 'abgelehnt'}.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Die Antwort wurde übermittelt.
              </p>
            </CardContent>
          </Card>
        )}

        {offer.workspace && (
          <footer className="space-y-1 border-t pt-4 text-xs text-muted-foreground">
            {offer.workspace.address && <p className="whitespace-pre-line">{offer.workspace.address}</p>}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {offer.workspace.vat_id && <span>USt-IdNr.: {offer.workspace.vat_id}</span>}
              {offer.workspace.email && <span>{offer.workspace.email}</span>}
              {offer.workspace.phone && <span>{offer.workspace.phone}</span>}
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}
