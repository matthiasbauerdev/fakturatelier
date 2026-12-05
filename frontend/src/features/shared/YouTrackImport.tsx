import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import api from '@/shared/api/client'
import type { Customer, YouTrackTicket } from '@/shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Loader2 } from 'lucide-react'
import type { ItemForm } from './ItemsEditor'

interface YouTrackImportProps {
  customer: Customer | undefined
  onImport: (items: ItemForm[]) => void
}

export function YouTrackImport({ customer, onImport }: YouTrackImportProps) {
  const [query, setQuery] = useState('')
  const [tickets, setTickets] = useState<YouTrackTicket[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')

  const loadMutation = useMutation({
    mutationFn: async () =>
      api.get('/workspace/youtrack/tickets', {
        params: { query, top: 50 },
      }),
    onSuccess: (res) => {
      setTickets(res.data)
      setSelected(new Set())
      setError('')
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'YouTrack-Abfrage fehlgeschlagen.'
      setError(message)
      setTickets([])
    },
  })

  const toggleTicket = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelected(next)
  }

  const handleImport = () => {
    if (!customer) return

    const items: ItemForm[] = tickets
      .filter((t) => selected.has(t.id))
      .map((t) => ({
        description: `${t.idReadable}: ${t.summary}`,
        quantity: String(t.spentTimeHours),
        unit_price: String(customer.hourly_rate),
      }))

    if (items.length === 0) return

    onImport(items)
    setSelected(new Set())
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <Label htmlFor="yt-query">YouTrack-Query</Label>
          <Input
            id="yt-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="z. B. project: ABC state: Open"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => loadMutation.mutate()}
          disabled={loadMutation.isPending || !customer}
        >
          {loadMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Tickets laden
        </Button>
      </div>

      {!customer && (
        <p className="text-sm text-muted-foreground">Bitte zuerst einen Kunden auswählen.</p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {tickets.length > 0 && (
        <div className="space-y-2">
          <div className="max-h-48 space-y-1 overflow-y-auto rounded border p-2">
            {tickets.map((ticket) => (
              <label key={ticket.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selected.has(ticket.id)}
                  onCheckedChange={() => toggleTicket(ticket.id)}
                />
                <span className="font-medium">{ticket.idReadable}</span>
                <span className="flex-1 truncate">{ticket.summary}</span>
                <span className="text-muted-foreground">{ticket.spentTimeHours} h</span>
              </label>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleImport}
            disabled={selected.size === 0}
          >
            {selected.size} Ticket{selected.size === 1 ? '' : 's'} importieren
          </Button>
        </div>
      )}
    </div>
  )
}
