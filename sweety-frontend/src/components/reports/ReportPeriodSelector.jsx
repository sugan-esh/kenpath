import { Calendar } from 'lucide-react'
import { getTodayDateString } from '../../constants/readings.js'

const PERIOD_OPTIONS = [
  { id: 'daily', label: 'Daily' },
  { id: 'mtd', label: 'Current Month' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'custom', label: 'Custom Range' },
]

export function ReportPeriodSelector({
  periodType,
  date,
  month,
  startDate,
  endDate,
  validationError,
  onPeriodChange,
  onDateChange,
  onMonthChange,
  onStartDateChange,
  onEndDateChange,
}) {
  const today = getTodayDateString()
  const currentMonth = today.slice(0, 7)

  return (
    <div className="swrep-controls">
      <div className="swrep-segmented" role="tablist" aria-label="Report period">
        {PERIOD_OPTIONS.map((option) => {
          const isActive = periodType === option.id
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onPeriodChange(option.id)}
              className={`swrep-segmented__btn ${isActive ? 'is-active' : ''}`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {periodType === 'daily' && (
        <div className="swrep-date-picker-group">
          <label htmlFor="swrep-daily-date" className="swrep-inline-label">
            <Calendar size={14} aria-hidden="true" />
            <span>Date</span>
          </label>
          <input
            id="swrep-daily-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => onDateChange(e.target.value)}
            className="swrep-date-input"
          />
        </div>
      )}

      {periodType === 'monthly' && (
        <div className="swrep-date-picker-group">
          <label htmlFor="swrep-month-picker" className="swrep-inline-label">
            <Calendar size={14} aria-hidden="true" />
            <span>Month</span>
          </label>
          <input
            id="swrep-month-picker"
            type="month"
            value={month}
            max={currentMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="swrep-date-input"
          />
        </div>
      )}

      {periodType === 'custom' && (
        <div className="swrep-custom-range">
          <div className="swrep-date-picker-group">
            <label htmlFor="swrep-start-date" className="swrep-inline-label">
              From
            </label>
            <input
              id="swrep-start-date"
              type="date"
              value={startDate}
              max={endDate || today}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="swrep-date-input"
            />
          </div>
          <div className="swrep-date-picker-group">
            <label htmlFor="swrep-end-date" className="swrep-inline-label">
              To
            </label>
            <input
              id="swrep-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              max={today}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="swrep-date-input"
            />
          </div>
        </div>
      )}

      {validationError && (
        <p className="swrep-control-error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  )
}

export default ReportPeriodSelector
