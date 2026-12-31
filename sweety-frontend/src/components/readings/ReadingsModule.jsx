import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  createReading,
  deleteReading,
  fetchReadings,
  updateReading,
} from '../../api/readings.js'
import {
  MAX_READINGS_PER_DAY,
  TIME_SLOTS,
  formatDisplayDate,
  getTodayDateString,
  shiftDateString,
} from '../../constants/readings.js'
import ReadingDrawer from './ReadingDrawer.jsx'
import ReadingHistory from './ReadingHistory.jsx'
import ConfirmDeleteModal from './ConfirmDeleteModal.jsx'
import './ReadingsModule.css'

const HISTORY_PAGE_SIZE = 10

export function ReadingsModule() {
  const today = getTodayDateString()
  const [selectedDate, setSelectedDate] = useState(today)
  const [dailyReadings, setDailyReadings] = useState([])
  const [dailyLoading, setDailyLoading] = useState(true)

  const [historyReadings, setHistoryReadings] = useState([])
  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    limit: HISTORY_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  })
  const [historyFilters, setHistoryFilters] = useState({
    date: '',
    timeSlot: '',
  })
  const [historyLoading, setHistoryLoading] = useState(true)

  const [drawerState, setDrawerState] = useState({
    open: false,
    key: 0,
    mode: 'create',
    targetId: null,
    initialValues: null,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [drawerApiError, setDrawerApiError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [notification, setNotification] = useState(null)

  const showNotification = useCallback((type, message) => {
    setNotification({ type, message, id: Date.now() })
  }, [])

  // Auto-dismiss notifications after 4.5s
  useEffect(() => {
    if (!notification) return undefined
    const timer = window.setTimeout(() => {
      setNotification(null)
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [notification])

  const loadDailyReadings = useCallback(
    async (dateStr) => {
      try {
        const data = await fetchReadings({ date: dateStr, limit: 10, page: 1 })
        setDailyReadings(data.readings || [])
      } catch (error) {
        showNotification(
          'error',
          error?.response?.data?.message || 'Could not load daily readings.',
        )
      } finally {
        setDailyLoading(false)
      }
    },
    [showNotification],
  )

  const loadHistory = useCallback(
    async (filters, page) => {
      try {
        const params = {
          page,
          limit: HISTORY_PAGE_SIZE,
        }
        if (filters.date) params.date = filters.date
        if (filters.timeSlot) params.timeSlot = filters.timeSlot

        const data = await fetchReadings(params)
        setHistoryReadings(data.readings || [])
        setHistoryPagination(
          data.pagination || {
            page: 1,
            limit: HISTORY_PAGE_SIZE,
            total: 0,
            totalPages: 1,
          },
        )
      } catch (error) {
        showNotification(
          'error',
          error?.response?.data?.message || 'Could not load reading history.',
        )
      } finally {
        setHistoryLoading(false)
      }
    },
    [showNotification],
  )

  useEffect(() => {
    let active = true
    fetchReadings({ date: selectedDate, limit: 10, page: 1 })
      .then((data) => {
        if (active) setDailyReadings(data.readings || [])
      })
      .catch((error) => {
        if (active) {
          showNotification(
            'error',
            error?.response?.data?.message || 'Could not load daily readings.',
          )
        }
      })
      .finally(() => {
        if (active) setDailyLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedDate, showNotification])

  useEffect(() => {
    let active = true
    const params = {
      page: historyPagination.page,
      limit: HISTORY_PAGE_SIZE,
    }
    if (historyFilters.date) params.date = historyFilters.date
    if (historyFilters.timeSlot) params.timeSlot = historyFilters.timeSlot

    fetchReadings(params)
      .then((data) => {
        if (active) {
          setHistoryReadings(data.readings || [])
          setHistoryPagination(
            data.pagination || {
              page: 1,
              limit: HISTORY_PAGE_SIZE,
              total: 0,
              totalPages: 1,
            },
          )
        }
      })
      .catch((error) => {
        if (active) {
          showNotification(
            'error',
            error?.response?.data?.message || 'Could not load reading history.',
          )
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })
    return () => {
      active = false
    }
  }, [historyFilters, historyPagination.page, showNotification])

  // Daily statistics calculated strictly from the selected date's real records
  const dailyStats = useMemo(() => {
    const count = dailyReadings.length
    if (count === 0) {
      return { count: 0, average: null, highest: null, lowest: null }
    }
    const values = dailyReadings.map((r) => r.value)
    const sum = values.reduce((acc, n) => acc + n, 0)
    return {
      count,
      average: Math.round(sum / count),
      highest: Math.max(...values),
      lowest: Math.min(...values),
    }
  }, [dailyReadings])

  const readingsBySlot = useMemo(() => {
    const map = {}
    dailyReadings.forEach((reading) => {
      map[reading.timeSlot] = reading
    })
    return map
  }, [dailyReadings])

  const nextAvailableSlot = useMemo(() => {
    const missing = TIME_SLOTS.find((slot) => !readingsBySlot[slot.value])
    return missing ? missing.value : TIME_SLOTS[0].value
  }, [readingsBySlot])

  const openCreateDrawer = (dateOverride = selectedDate, slotOverride = nextAvailableSlot) => {
    setDrawerApiError('')
    setDrawerState((prev) => ({
      open: true,
      key: prev.key + 1,
      mode: 'create',
      targetId: null,
      initialValues: {
        readingDate: dateOverride,
        timeSlot: slotOverride,
        value: '',
      },
    }))
  }

  const openEditDrawer = (reading) => {
    setDrawerApiError('')
    setDrawerState((prev) => ({
      open: true,
      key: prev.key + 1,
      mode: 'edit',
      targetId: reading.id,
      initialValues: {
        readingDate: reading.readingDate,
        timeSlot: reading.timeSlot,
        value: reading.value,
      },
    }))
  }

  const closeDrawer = () => {
    if (isSaving) return
    setDrawerApiError('')
    setDrawerState((prev) => ({ ...prev, open: false }))
  }

  const refreshData = async (nextHistoryPage = historyPagination.page) => {
    await Promise.all([
      loadDailyReadings(selectedDate),
      loadHistory(historyFilters, nextHistoryPage),
    ])
  }

  const handleDrawerSubmit = async (payload) => {
    setIsSaving(true)
    setDrawerApiError('')

    try {
      if (drawerState.mode === 'edit' && drawerState.targetId) {
        await updateReading(drawerState.targetId, payload)
        showNotification('success', 'Reading updated successfully.')
      } else {
        await createReading(payload)
        showNotification('success', 'Reading added successfully.')
      }

      setDrawerState((prev) => ({ ...prev, open: false }))
      await refreshData(drawerState.mode === 'create' ? 1 : historyPagination.page)
      if (drawerState.mode === 'create' && historyPagination.page !== 1) {
        setHistoryPagination((prev) => ({ ...prev, page: 1 }))
      }
    } catch (error) {
      const message =
        error?.response?.data?.message || 'Unable to save reading. Please try again.'
      setDrawerApiError(message)
      showNotification('error', message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDelete = async (reading) => {
    setIsDeleting(true)
    try {
      await deleteReading(reading.id)
      setDeleteTarget(null)
      showNotification('success', 'Reading deleted successfully.')

      const targetPage =
        historyReadings.length === 1 && historyPagination.page > 1
          ? historyPagination.page - 1
          : historyPagination.page

      await refreshData(targetPage)
      if (targetPage !== historyPagination.page) {
        setHistoryPagination((prev) => ({ ...prev, page: targetPage }))
      }
    } catch (error) {
      showNotification(
        'error',
        error?.response?.data?.message || 'Unable to delete reading. Please try again.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const handleFilterChange = (partial) => {
    setHistoryLoading(true)
    setHistoryFilters((prev) => ({ ...prev, ...partial }))
    setHistoryPagination((prev) => ({ ...prev, page: 1 }))
  }

  const handleClearFilters = () => {
    setHistoryLoading(true)
    setHistoryFilters({ date: '', timeSlot: '' })
    setHistoryPagination((prev) => ({ ...prev, page: 1 }))
  }

  const handlePageChange = (nextPage) => {
    setHistoryLoading(true)
    setHistoryPagination((prev) => ({ ...prev, page: nextPage }))
  }

  const handleSelectDate = (nextDate) => {
    if (!nextDate) return
    setDailyLoading(true)
    setSelectedDate(nextDate)
  }

  const canGoNextDate = selectedDate < today
  const completionPercent = Math.round((dailyStats.count / MAX_READINGS_PER_DAY) * 100)

  return (
    <div className="swr-module">
      {/* Page Header */}
      <header className="swr-header">
        <div>
          <h1 className="swr-header__title">Blood Glucose Readings</h1>
          <p className="swr-header__subtitle">
            Track and manage your daily blood glucose levels.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateDrawer()}
          className="swr-btn swr-btn--primary swr-btn--add"
        >
          <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
          <span>Add Reading</span>
        </button>
      </header>

      {/* Notification Banner */}
      {notification && (
        <div
          role={notification.type === 'error' ? 'alert' : 'status'}
          className={`swr-toast swr-toast--${notification.type}`}
        >
          <div className="swr-toast__body">
            {notification.type === 'success' && (
              <CheckCircle2 size={18} aria-hidden="true" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="swr-toast__close"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* SECTION 1: DAILY OVERVIEW */}
      <section aria-label="Daily overview" className="swr-stats-grid">
        <article className="swr-stat-card">
          <div className="swr-stat-card__top">
            <span className="swr-stat-card__label">Daily readings</span>
            <span className="swr-stat-card__icon" aria-hidden="true">
              <CheckCircle2 size={17} />
            </span>
          </div>
          <p className="swr-stat-card__value">
            {dailyLoading ? '—' : `${dailyStats.count}`}
            <span className="swr-stat-card__unit"> / {MAX_READINGS_PER_DAY}</span>
          </p>
          <p className="swr-stat-card__meta">
            {dailyStats.count === MAX_READINGS_PER_DAY
              ? 'All daily slots completed'
              : dailyStats.count === 0
                ? 'No readings logged for this date'
                : `${MAX_READINGS_PER_DAY - dailyStats.count} remaining`}
          </p>
        </article>

        <article className="swr-stat-card">
          <div className="swr-stat-card__top">
            <span className="swr-stat-card__label">Average glucose</span>
            <span className="swr-stat-card__icon" aria-hidden="true">
              <Activity size={17} />
            </span>
          </div>
          <p className="swr-stat-card__value">
            {dailyLoading || dailyStats.average === null ? '—' : dailyStats.average}
            {dailyStats.average !== null && (
              <span className="swr-stat-card__unit"> mg/dL</span>
            )}
          </p>
          <p className="swr-stat-card__meta">
            {dailyStats.average === null ? 'Waiting for readings' : 'Mean for selected date'}
          </p>
        </article>

        <article className="swr-stat-card">
          <div className="swr-stat-card__top">
            <span className="swr-stat-card__label">Highest reading</span>
            <span className="swr-stat-card__icon" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
          </div>
          <p className="swr-stat-card__value">
            {dailyLoading || dailyStats.highest === null ? '—' : dailyStats.highest}
            {dailyStats.highest !== null && (
              <span className="swr-stat-card__unit"> mg/dL</span>
            )}
          </p>
          <p className="swr-stat-card__meta">
            {dailyStats.highest === null ? 'No high value yet' : 'Peak recorded value'}
          </p>
        </article>

        <article className="swr-stat-card">
          <div className="swr-stat-card__top">
            <span className="swr-stat-card__label">Lowest reading</span>
            <span className="swr-stat-card__icon" aria-hidden="true">
              <ArrowDownRight size={17} />
            </span>
          </div>
          <p className="swr-stat-card__value">
            {dailyLoading || dailyStats.lowest === null ? '—' : dailyStats.lowest}
            {dailyStats.lowest !== null && (
              <span className="swr-stat-card__unit"> mg/dL</span>
            )}
          </p>
          <p className="swr-stat-card__meta">
            {dailyStats.lowest === null ? 'No low value yet' : 'Lowest recorded value'}
          </p>
        </article>
      </section>

      {/* SECTION 2: DAILY TRACKER */}
      <section className="swr-panel" aria-labelledby="swr-tracker-title">
        <div className="swr-panel__header swr-panel__header--wrap">
          <div>
            <div className="swr-tracker-title-row">
              <h2 id="swr-tracker-title" className="swr-panel__title">
                Daily Tracker
              </h2>
              <span className="swr-completion-pill">
                {dailyStats.count}/{MAX_READINGS_PER_DAY} completed
              </span>
            </div>
            <p className="swr-panel__subtitle">{formatDisplayDate(selectedDate)}</p>
          </div>

          <div className="swr-date-nav" aria-label="Select tracker date">
            <button
              type="button"
              onClick={() => handleSelectDate(shiftDateString(selectedDate, -1))}
              className="swr-icon-btn"
              aria-label="Previous day"
            >
              <ChevronLeft size={18} />
            </button>
            <input
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => handleSelectDate(e.target.value)}
              className="swr-date-input"
              aria-label="Tracker date"
            />
            <button
              type="button"
              disabled={!canGoNextDate}
              onClick={() => canGoNextDate && handleSelectDate(shiftDateString(selectedDate, 1))}
              className="swr-icon-btn"
              aria-label="Next day"
            >
              <ChevronRight size={18} />
            </button>
            {selectedDate !== today && (
              <button
                type="button"
                onClick={() => handleSelectDate(today)}
                className="swr-btn swr-btn--ghost-sm"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Subtle progress bar */}
        <div className="swr-progress" aria-hidden="true">
          <div className="swr-progress__fill" style={{ width: `${completionPercent}%` }} />
        </div>

        <div className="swr-slots-grid">
          {TIME_SLOTS.map((slot) => {
            const SlotIcon = slot.icon
            const record = readingsBySlot[slot.value]
            const isCompleted = Boolean(record)

            return (
              <article
                key={slot.value}
                className={`swr-slot-card ${isCompleted ? 'is-completed' : 'is-pending'}`}
              >
                <div className="swr-slot-card__top">
                  <span className="swr-slot-card__icon" aria-hidden="true">
                    <SlotIcon size={19} strokeWidth={2} />
                  </span>
                  <span
                    className={`swr-status-pill ${isCompleted ? 'is-completed' : 'is-pending'}`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Clock size={13} aria-hidden="true" />
                        <span>Pending</span>
                      </>
                    )}
                  </span>
                </div>

                <h3 className="swr-slot-card__title">{slot.label}</h3>

                {isCompleted ? (
                  <p className="swr-slot-card__value">
                    {record.value} <span>mg/dL</span>
                  </p>
                ) : (
                  <p className="swr-slot-card__empty">Not recorded yet</p>
                )}

                <div className="swr-slot-card__actions">
                  {isCompleted ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditDrawer(record)}
                        className="swr-action-btn"
                      >
                        <Pencil size={14} aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(record)}
                        className="swr-action-btn swr-action-btn--danger"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openCreateDrawer(selectedDate, slot.value)}
                      className="swr-btn swr-btn--slot-add"
                    >
                      <Plus size={15} aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* SECTION 4: READING HISTORY */}
      <ReadingHistory
        readings={historyReadings}
        pagination={historyPagination}
        filters={historyFilters}
        isLoading={historyLoading}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        onPageChange={handlePageChange}
        onEdit={openEditDrawer}
        onDelete={setDeleteTarget}
      />

      {/* SECTION 3: ADD / EDIT DRAWER */}
      <ReadingDrawer
        key={drawerState.key}
        isOpen={drawerState.open}
        mode={drawerState.mode}
        initialValues={drawerState.initialValues}
        isSubmitting={isSaving}
        apiError={drawerApiError}
        onClose={closeDrawer}
        onSubmit={handleDrawerSubmit}
      />

      {/* DELETE CONFIRMATION DIALOG */}
      <ConfirmDeleteModal
        reading={deleteTarget}
        isDeleting={isDeleting}
        onCancel={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default ReadingsModule
