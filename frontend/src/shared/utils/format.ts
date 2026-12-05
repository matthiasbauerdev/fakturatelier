export function formatCurrency(value: number | string, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits,
  }).format(Number(value))
}

export function formatHours(value: number | string) {
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(Number(value))} h`
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '-'
  const str = String(value)
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(str)
  if (Number.isNaN(date.getTime())) return str
  return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatMonth(month: string) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString('de-DE', {
    month: 'short',
    year: '2-digit',
  })
}

export function formatAxisCurrency(value: number) {
  if (Math.abs(value) >= 1000) {
    return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(value / 1000)}k €`
  }
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(value)} €`
}
