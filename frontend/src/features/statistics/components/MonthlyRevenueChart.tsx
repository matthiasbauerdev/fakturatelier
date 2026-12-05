import type { MonthlyStat } from '@/shared/types'
import { formatAxisCurrency, formatCurrency, formatMonth } from '@/shared/utils/format'

export interface ChartSeries {
  key: 'offersAmount' | 'invoicesAmount' | 'paidAmount'
  label: string
  color: string
}

interface MonthlyRevenueChartProps {
  data: MonthlyStat[]
  series: ChartSeries[]
}

const WIDTH = 800
const HEIGHT = 300
const PADDING = { top: 16, right: 16, bottom: 36, left: 56 }

function niceMax(value: number) {
  if (value <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const normalized = value / magnitude
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return nice * magnitude
}

export function MonthlyRevenueChart({ data, series }: MonthlyRevenueChartProps) {
  const innerWidth = WIDTH - PADDING.left - PADDING.right
  const innerHeight = HEIGHT - PADDING.top - PADDING.bottom

  const maxValue = Math.max(
    1,
    ...data.flatMap((row) => series.map((item) => Number(row[item.key]))),
  )
  const yMax = niceMax(maxValue * 1.1)
  const ticks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i)
  const yScale = (value: number) => PADDING.top + innerHeight - (value / yMax) * innerHeight

  const groupWidth = data.length > 0 ? innerWidth / data.length : innerWidth
  const barWidth = Math.min(18, Math.max(4, groupWidth / (series.length + 1)))
  const barGap = 2
  const seriesWidth = barWidth * series.length + barGap * (series.length - 1)
  const labelEvery = Math.max(1, Math.ceil(data.length / 12))

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full" role="img" aria-label="Umsatzdiagramm">
        {ticks.map((tick) => {
          const y = yScale(tick)
          return (
            <g key={tick}>
              <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={y} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text x={PADDING.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
                {formatAxisCurrency(tick)}
              </text>
            </g>
          )
        })}

        {data.map((row, index) => {
          const groupX = PADDING.left + index * groupWidth + groupWidth / 2 - seriesWidth / 2
          const labelX = PADDING.left + index * groupWidth + groupWidth / 2
          const showLabel = index % labelEvery === 0 || index === data.length - 1

          return (
            <g key={row.month}>
              {series.map((item, seriesIndex) => {
                const value = Number(row[item.key])
                const height = (value / yMax) * innerHeight
                const x = groupX + seriesIndex * (barWidth + barGap)
                const y = PADDING.top + innerHeight - height

                return (
                  <rect
                    key={item.key}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(height, value > 0 ? 2 : 0)}
                    rx="3"
                    fill={item.color}
                  >
                    <title>{`${formatMonth(row.month)} · ${item.label}: ${formatCurrency(value)}`}</title>
                  </rect>
                )
              })}
              {showLabel && (
                <text x={labelX} y={HEIGHT - 10} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
                  {formatMonth(row.month)}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  )
}
