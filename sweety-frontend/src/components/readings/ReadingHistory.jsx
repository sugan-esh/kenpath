import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  FilterX,
  Pencil,
  Trash2,
} from 'lucide-react'
import {
  TIME_SLOTS,
  TIME_SLOT_MAP,
  formatShortDate,
  getTodayDateString,
} from '../../constants/readings.js'

export function ReadingHistory({
  readings,
  pagination,
  filters,
  isLoading,
  onFilterChange,
  onClearFilters,
  onPageChange,
  onEdit,
  onDelete,
}) {
  const today = getTodayDateString()
  const hasFilters = Boolean(filters.date || filters.timeSlot)

  return (
    <section className="swr-panel" aria-labelledby="swr-history-title">
      <div className="swr-panel__header swr-panel__header--wrap">
        <div>
          <h2 id="swr-history-title" className="swr-panel__title">
            Reading History
          </h2>
          <p className="swr-panel__subtitle">
            {pagination.total} {pagination.total === 1 ? 'record' : 'records'} found
            {hasFilters ? ' matching current filters' : ' · latest records first'}
          </p>
        </div>

        <div className="swr-filters">
          <label className="swr-sr-only" htmlFor="swr-filter-date">
            Filter by date
          </label>
          <input
            id="swr-filter-date"
            type="date"
            max={today}
            value={filters.date}
            onChange={(e) => onFilterChange({ date: e.target.value })}
            className="swr-filter-control"
            aria-label="Filter readings by date"
          />

          <label className="swr-sr-only" htmlFor="swr-filter-slot">
            Filter by time slot
          </label>
          <select
            id="swr-filter-slot"
            value={filters.timeSlot}
            onChange={(e) => onFilterChange({ timeSlot: e.target.value })}
            className="swr-filter-control"
            aria-label="Filter readings by time slot"
          >
            <option value="">All time slots</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="swr-btn swr-btn--ghost-sm"
            >
              <FilterX size={15} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="swr-history-empty">Loading readings...</div>
      ) : readings.length === 0 ? (
        <div className="swr-history-empty">
          <span className="swr-history-empty__icon" aria-hidden="true">
            <Droplets size={22} />
          </span>
          <p className="swr-history-empty__title">
            {hasFilters ? 'No readings match your filters' : 'No readings recorded yet'}
          </p>
          <p className="swr-history-empty__text">
            {hasFilters
              ? 'Try clearing or adjusting your date and time-slot filters.'
              : 'Use "+ Add Reading" or select any daily tracker slot to log your first reading.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="swr-table-wrap">
            <table className="swr-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time slot</th>
                  <th>Glucose value</th>
                  <th className="swr-th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => {
                  const slot = TIME_SLOT_MAP[reading.timeSlot]
                  const SlotIcon = slot?.icon || Droplets
                  return (
                    <tr key={reading.id}>
                      <td className="swr-td-date">{formatShortDate(reading.readingDate)}</td>
                      <td>
                        <span className="swr-slot-chip">
                          <SlotIcon size={14} aria-hidden="true" />
                          <span>{slot?.label || reading.timeSlot}</span>
                        </span>
                      </td>
                      <td>
                        <span className="swr-value-badge">
                          {reading.value} <small>mg/dL</small>
                        </span>
                      </td>
                      <td className="swr-td-actions">
                        <div className="swr-row-actions">
                          <button
                            type="button"
                            onClick={() => onEdit(reading)}
                            className="swr-action-btn"
                            aria-label={`Edit reading from ${reading.readingDate}`}
                          >
                            <Pencil size={15} aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(reading)}
                            className="swr-action-btn swr-action-btn--danger"
                            aria-label={`Delete reading from ${reading.readingDate}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="swr-mobile-list">
            {readings.map((reading) => {
              const slot = TIME_SLOT_MAP[reading.timeSlot]
              const SlotIcon = slot?.icon || Droplets
              return (
                <article key={reading.id} className="swr-mobile-card">
                  <div className="swr-mobile-card__top">
                    <div>
                      <p className="swr-mobile-card__date">
                        {formatShortDate(reading.readingDate)}
                      </p>
                      <span className="swr-slot-chip">
                        <SlotIcon size={14} aria-hidden="true" />
                        <span>{slot?.label || reading.timeSlot}</span>
                      </span>
                    </div>
                    <span className="swr-value-badge">
                      {reading.value} <small>mg/dL</small>
                    </span>
                  </div>
                  <div className="swr-mobile-card__actions">
                    <button
                      type="button"
                      onClick={() => onEdit(reading)}
                      className="swr-action-btn"
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(reading)}
                      className="swr-action-btn swr-action-btn--danger"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="swr-pagination" aria-label="Pagination">
              <span className="swr-pagination__info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="swr-pagination__controls">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => onPageChange(pagination.page - 1)}
                  className="swr-page-btn"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => onPageChange(pagination.page + 1)}
                  className="swr-page-btn"
                  aria-label="Next page"
                >
                  <span>Next</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default ReadingHistory
