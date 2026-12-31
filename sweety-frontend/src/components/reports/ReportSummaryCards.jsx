import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  ClipboardCheck,
} from 'lucide-react'
import { formatShortDate } from '../../constants/readings.js'

export function ReportSummaryCards({ summary, period }) {
  const hasData = summary.totalReadings > 0

  const cards = [
    {
      label: 'Average glucose',
      value: hasData ? summary.average : '—',
      unit: hasData ? 'mg/dL' : '',
      meta: hasData
        ? `Across ${period.daysCount} day${period.daysCount === 1 ? '' : 's'}`
        : 'No readings recorded',
      icon: Activity,
    },
    {
      label: 'Lowest reading',
      value: hasData ? summary.min : '—',
      unit: hasData ? 'mg/dL' : '',
      meta: summary.lowestReading
        ? `${formatShortDate(summary.lowestReading.readingDate)} · ${summary.lowestReading.timeSlotLabel}`
        : '—',
      icon: ArrowDownRight,
    },
    {
      label: 'Highest reading',
      value: hasData ? summary.max : '—',
      unit: hasData ? 'mg/dL' : '',
      meta: summary.highestReading
        ? `${formatShortDate(summary.highestReading.readingDate)} · ${summary.highestReading.timeSlotLabel}`
        : '—',
      icon: ArrowUpRight,
    },
    {
      label: 'Total readings',
      value: `${summary.totalReadings}`,
      unit: `/ ${summary.expectedReadings}`,
      meta: `${summary.completionRate}% logged in period`,
      icon: ClipboardCheck,
    },
  ]

  return (
    <section className="swrep-stats-grid" aria-label="Report summary statistics">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <article key={card.label} className="swrep-stat-card">
            <div className="swrep-stat-card__top">
              <span className="swrep-stat-card__label">{card.label}</span>
              <span className="swrep-stat-card__icon" aria-hidden="true">
                <Icon size={16} strokeWidth={2} />
              </span>
            </div>
            <p className="swrep-stat-card__value">
              {card.value}{' '}
              {card.unit && <span className="swrep-stat-card__unit">{card.unit}</span>}
            </p>
            <p className="swrep-stat-card__meta">{card.meta}</p>
          </article>
        )
      })}
    </section>
  )
}

export default ReportSummaryCards
