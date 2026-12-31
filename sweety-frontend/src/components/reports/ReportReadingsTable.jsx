import { FileText } from 'lucide-react'
import { TIME_SLOT_MAP, formatShortDate } from '../../constants/readings.js'

export function ReportReadingsTable({ readings, periodLabel }) {
  return (
    <section className="swrep-card" aria-labelledby="swrep-readings-title">
      <div className="swrep-card__header">
        <div>
          <h2 id="swrep-readings-title" className="swrep-card__title">
            Readings in Period ({readings.length})
          </h2>
          <p className="swrep-card__subtitle">
            All recorded readings included in {periodLabel}.
          </p>
        </div>
      </div>

      {readings.length === 0 ? (
        <div className="swrep-table-empty">
          <span className="swrep-table-empty__icon" aria-hidden="true">
            <FileText size={22} />
          </span>
          <h3 className="swrep-table-empty__title">No readings for this period</h3>
          <p className="swrep-table-empty__text">
            Try selecting a different date range or add readings from the Readings tab.
          </p>
        </div>
      ) : (
        <>
          <div className="swrep-table-wrap">
            <table className="swrep-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time Slot</th>
                  <th className="swrep-text-right">Glucose Value</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => {
                  const meta = TIME_SLOT_MAP[reading.timeSlot]
                  const Icon = meta?.icon
                  return (
                    <tr key={reading.id}>
                      <td className="swrep-td-date">
                        {formatShortDate(reading.readingDate)}
                      </td>
                      <td>
                        <span className="swrep-slot-chip">
                          {Icon && <Icon size={14} aria-hidden="true" />}
                          <span>{reading.timeSlotLabel}</span>
                        </span>
                      </td>
                      <td className="swrep-text-right">
                        <span className="swrep-value">
                          {reading.value} <small>mg/dL</small>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="swrep-mobile-list">
            {readings.map((reading) => {
              const meta = TIME_SLOT_MAP[reading.timeSlot]
              const Icon = meta?.icon
              return (
                <article key={reading.id} className="swrep-mobile-card">
                  <div>
                    <p className="swrep-mobile-card__date">
                      {formatShortDate(reading.readingDate)}
                    </p>
                    <span className="swrep-slot-chip">
                      {Icon && <Icon size={13} aria-hidden="true" />}
                      <span>{reading.timeSlotLabel}</span>
                    </span>
                  </div>
                  <span className="swrep-value">
                    {reading.value} <small>mg/dL</small>
                  </span>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default ReportReadingsTable
