import { CheckCircle2, Circle, Plus } from 'lucide-react'
import { TIME_SLOT_MAP } from '../../constants/readings.js'

export function TodayCheckInCard({ todayCheckIn, onLogReading }) {
  const { completedCount, totalSlots, slots } = todayCheckIn
  const progressPct = totalSlots > 0 ? Math.round((completedCount / totalSlots) * 100) : 0

  return (
    <section className="swd-card" aria-labelledby="swd-today-title">
      <div className="swd-card__header">
        <div>
          <h2 id="swd-today-title" className="swd-card__title">
            Today&apos;s Check-In
          </h2>
          <p className="swd-card__subtitle">
            {completedCount} of {totalSlots} daily slots logged today.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogReading}
          className="swd-btn swd-btn--ghost-sm"
        >
          <Plus size={14} aria-hidden="true" />
          <span>Log</span>
        </button>
      </div>

      <div className="swd-progress" aria-hidden="true">
        <div className="swd-progress__fill" style={{ width: `${progressPct}%` }} />
      </div>

      <ul className="swd-today-list">
        {slots.map((slot) => {
          const meta = TIME_SLOT_MAP[slot.timeSlot]
          const Icon = meta?.icon
          const done = Boolean(slot.reading)
          return (
            <li key={slot.timeSlot} className={`swd-today-item ${done ? 'is-done' : ''}`}>
              <div className="swd-today-item__left">
                <span className="swd-today-item__icon" aria-hidden="true">
                  {Icon && <Icon size={16} />}
                </span>
                <div>
                  <p className="swd-today-item__label">{slot.label}</p>
                  <p className="swd-today-item__status">
                    {done ? `${slot.reading.value} mg/dL` : 'Pending'}
                  </p>
                </div>
              </div>
              <span className={`swd-today-item__check ${done ? 'is-done' : ''}`}>
                {done ? (
                  <CheckCircle2 size={18} aria-label="Logged" />
                ) : (
                  <Circle size={18} aria-label="Pending" />
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default TodayCheckInCard
