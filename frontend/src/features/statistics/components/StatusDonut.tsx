import { formatCurrency } from '@/shared/utils/format'

export interface DonutItem {
  label: string
  value: number | string
  color: string
}

interface StatusDonutProps {
  items: DonutItem[]
}

export function StatusDonut({ items }: StatusDonutProps) {
  const total = items.reduce((sum, item) => sum + Number(item.value), 0)

  if (total <= 0) {
    return <p className="text-sm text-muted-foreground">Keine Daten im gewählten Zeitraum.</p>
  }

  let offset = 0
  const gradient = items
    .filter((item) => Number(item.value) > 0)
    .map((item) => {
      const percent = (Number(item.value) / total) * 100
      const start = offset
      offset += percent
      return `${item.color} ${start}% ${offset}%`
    })
    .join(', ')

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-40 w-40 shrink-0 rounded-full" style={{ background: `conic-gradient(${gradient})` }}>
        <div className="absolute inset-3 rounded-full bg-card" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-semibold">{formatCurrency(total, 0)}</span>
          <span className="text-xs text-muted-foreground">Gesamt</span>
        </div>
      </div>

      <div className="w-full space-y-2">
        {items.map((item) => {
          const percent = total > 0 ? (Number(item.value) / total) * 100 : 0
          return (
            <div key={item.label} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                <span className="truncate">{item.label}</span>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-medium">{formatCurrency(item.value)}</span>
                <span className="ml-2 text-xs text-muted-foreground">{percent.toFixed(1)}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
