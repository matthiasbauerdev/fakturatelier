import { TableHead } from '@/components/ui/table'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SortableColumn = 'date' | 'number' | 'amount' | 'customer'

interface SortableHeadProps {
  label: string
  sortKey: SortableColumn
  sort: string
  onSort: (key: SortableColumn) => void
  className?: string
}

export function SortableHead({ label, sortKey, sort, onSort, className }: SortableHeadProps) {
  const active = sort === `${sortKey}_asc` || sort === `${sortKey}_desc`
  const ascending = sort === `${sortKey}_asc`

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'flex items-center gap-1 font-medium transition-colors hover:text-foreground',
          active ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {label}
        {active ? (
          ascending ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
        )}
      </button>
    </TableHead>
  )
}
