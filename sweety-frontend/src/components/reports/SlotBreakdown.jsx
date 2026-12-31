import { TIME_SLOT_MAP } from '../../constants/readings.js'

export function SlotBreakdown({ slotBreakdown }) {
  return (
    <section className="swrep-card" aria-labelledby="swrep-slot-title">
      <div className="swrep-card__header">
        <div>
          <h2 id="swrep-slot-title" className="swrep-card__title">
            Time Slot Breakdown
          </h2>
          <p className="swrep-card__subtitle">
            Average, lowest, and highest values grouped by daily reading slot.
          </p>
        </div>
      </div>

      <div className="swrep-slots-grid">
        {slotBreakdown.map((slot) => {
          const meta = TIME_SLOT_MAP[slot.timeSlot]
          const Icon = meta?.icon
          const hasData = slot.count > 0

          return (
            <div
              key={slot.timeSlot}
              className={`swrep-slot-item ${hasData ? 'has-data' : ''}`}
            >
              <div className="swrep-slot-item__top">
                <span className="swrep-slot-item__icon" aria-hidden="true">
                  {Icon && <Icon size={17} strokeWidth={2} />}
                </span>
                <span className="swrep-slot-item__count">
                  {slot.count} reading{slot.count === 1 ? '' : 's'}
                </span>
              </div>

              <h3 className="swrep-slot-item__label">{slot.label}</h3>
              <p className="swrep-slot-item__avg">
                {hasData ? (
                  <>
                    {slot.average} <span>mg/dL avg</span>
                  </>
                ) : (
                  <span className="swrep-slot-item__empty">No readings</span>
                )}
              </p>

              {hasData && (
                <div className="swrep-slot-item__range">
                  <span>Low: {slot.min}</span>
                  <span>High: {slot.max}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default SlotBreakdown
