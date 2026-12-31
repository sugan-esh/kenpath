import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { getTodayDateString } from '../constants/readings.js'
import {
  downloadReportCsv,
  downloadReportPdf,
  fetchGlucoseReport,
} from '../services/reportService.js'
import ReportPeriodSelector from '../components/reports/ReportPeriodSelector.jsx'
import ExportMenu from '../components/reports/ExportMenu.jsx'
import ReportSummaryCards from '../components/reports/ReportSummaryCards.jsx'
import SlotBreakdown from '../components/reports/SlotBreakdown.jsx'
import GlucoseTrendChart from '../components/reports/GlucoseTrendChart.jsx'
import ReportReadingsTable from '../components/reports/ReportReadingsTable.jsx'
import './Reports.css'

function getCurrentMonthStart(todayStr) {
  return `${todayStr.slice(0, 7)}-01`
}

function validateSelection({ periodType, date, month, startDate, endDate, today }) {
  if (periodType === 'daily') {
    if (!date) return 'Please select a date.'
    if (date > today) return 'Future dates are not allowed.'
    return ''
  }
  if (periodType === 'monthly') {
    if (!month) return 'Please select a month.'
    if (month > today.slice(0, 7)) return 'Future months are not allowed.'
    return ''
  }
  if (periodType === 'custom') {
    if (!startDate || !endDate) return 'Please select both start and end dates.'
    if (startDate > today || endDate > today) return 'Future dates are not allowed.'
    if (startDate > endDate) return 'Start date must be on or before end date.'
    return ''
  }
  return ''
}

export function Reports() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const today = useMemo(() => getTodayDateString(), [])
  const [periodType, setPeriodType] = useState('mtd')
  const [date, setDate] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [startDate, setStartDate] = useState(() => getCurrentMonthStart(today))
  const [endDate, setEndDate] = useState(today)
  const [reloadCounter, setReloadCounter] = useState(0)

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [exportingFormat, setExportingFormat] = useState(null)
  const [toast, setToast] = useState(null)

  const validationError = useMemo(
    () =>
      validateSelection({
        periodType,
        date,
        month,
        startDate,
        endDate,
        today,
      }),
    [periodType, date, month, startDate, endDate, today],
  )

  const queryParams = useMemo(() => {
    if (periodType === 'daily') {
      return { period: 'daily', date }
    }
    if (periodType === 'monthly') {
      return { period: 'monthly', month }
    }
    if (periodType === 'custom') {
      return { period: 'custom', startDate, endDate }
    }
    return { period: 'mtd' }
  }, [periodType, date, month, startDate, endDate])

  useEffect(() => {
    if (validationError) {
      return undefined
    }

    let active = true

    fetchGlucoseReport(queryParams)
      .then((data) => {
        if (!active) return
        setReport(data)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        if (error?.response?.status === 401) {
          logout()
          navigate('/login', { replace: true })
          return
        }
        setLoadError(
          error?.response?.data?.message ||
            'Unable to load your glucose report. Please try again.',
        )
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [queryParams, validationError, reloadCounter, logout, navigate])

  const beginRefresh = (nextValid = true) => {
    setToast(null)
    setLoadError('')
    if (nextValid) {
      setLoading(true)
    }
  }

  const handlePeriodChange = (nextType) => {
    const nextErr = validateSelection({
      periodType: nextType,
      date,
      month,
      startDate,
      endDate,
      today,
    })
    setPeriodType(nextType)
    beginRefresh(!nextErr)
  }

  const handleDateChange = (nextDate) => {
    const nextErr = validateSelection({
      periodType: 'daily',
      date: nextDate,
      month,
      startDate,
      endDate,
      today,
    })
    setDate(nextDate)
    beginRefresh(!nextErr)
  }

  const handleMonthChange = (nextMonth) => {
    const nextErr = validateSelection({
      periodType: 'monthly',
      date,
      month: nextMonth,
      startDate,
      endDate,
      today,
    })
    setMonth(nextMonth)
    beginRefresh(!nextErr)
  }

  const handleStartDateChange = (nextStart) => {
    const nextErr = validateSelection({
      periodType: 'custom',
      date,
      month,
      startDate: nextStart,
      endDate,
      today,
    })
    setStartDate(nextStart)
    beginRefresh(!nextErr)
  }

  const handleEndDateChange = (nextEnd) => {
    const nextErr = validateSelection({
      periodType: 'custom',
      date,
      month,
      startDate,
      endDate: nextEnd,
      today,
    })
    setEndDate(nextEnd)
    beginRefresh(!nextErr)
  }

  const handleRetry = () => {
    beginRefresh(true)
    setReloadCounter((count) => count + 1)
  }

  const handleExportPdf = useCallback(async () => {
    if (!report || report.readings.length === 0) return
    setToast(null)
    setExportingFormat('pdf')
    try {
      const filename = await downloadReportPdf(queryParams, report.period.fileSlug)
      setToast({
        type: 'success',
        message: `Downloaded PDF report: ${filename}`,
      })
    } catch (error) {
      setToast({
        type: 'error',
        message: error.message || 'Could not export PDF report.',
      })
    } finally {
      setExportingFormat(null)
    }
  }, [queryParams, report])

  const handleExportCsv = useCallback(async () => {
    if (!report || report.readings.length === 0) return
    setToast(null)
    setExportingFormat('csv')
    try {
      const filename = await downloadReportCsv(queryParams, report.period.fileSlug)
      setToast({
        type: 'success',
        message: `Downloaded CSV readings: ${filename}`,
      })
    } catch (error) {
      setToast({
        type: 'error',
        message: error.message || 'Could not export CSV readings.',
      })
    } finally {
      setExportingFormat(null)
    }
  }, [queryParams, report])

  const hasReadings = Boolean(report && report.readings.length > 0)
  const periodLabel = report?.period?.label || 'Selected period'
  const showLoading = loading && !validationError

  return (
    <div className="swrep-page">
      <div className="swrep-header">
        <div>
          <h1 className="swrep-title">Glucose Reports</h1>
          <p className="swrep-subtitle">
            {report?.period
              ? `${report.period.label} · ${report.period.startDate} to ${report.period.endDate}`
              : 'Review summaries and export reports for any selected period.'}
          </p>
        </div>

        <ExportMenu
          disabled={!hasReadings || showLoading || Boolean(validationError)}
          exportingFormat={exportingFormat}
          periodLabel={periodLabel}
          onExportPdf={handleExportPdf}
          onExportCsv={handleExportCsv}
        />
      </div>

      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`swrep-toast swrep-toast--${toast.type}`}
        >
          <span className="swrep-toast__body">
            {toast.type === 'success' ? (
              <CheckCircle2 size={17} aria-hidden="true" />
            ) : (
              <AlertCircle size={17} aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="swrep-toast__close"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <ReportPeriodSelector
        periodType={periodType}
        date={date}
        month={month}
        startDate={startDate}
        endDate={endDate}
        validationError={validationError}
        onPeriodChange={handlePeriodChange}
        onDateChange={handleDateChange}
        onMonthChange={handleMonthChange}
        onStartDateChange={handleStartDateChange}
        onEndDateChange={handleEndDateChange}
      />

      {showLoading ? (
        <div className="swrep-card swrep-state-card" role="status" aria-live="polite">
          <Loader2 size={24} className="swrep-spinner swrep-spinner--primary" />
          <p className="swrep-state-card__text">Generating report...</p>
        </div>
      ) : loadError ? (
        <div className="swrep-card swrep-state-card" role="alert">
          <span className="swrep-state-card__icon swrep-state-card__icon--error">
            <AlertCircle size={22} />
          </span>
          <h2 className="swrep-state-card__title">Could not load report</h2>
          <p className="swrep-state-card__text">{loadError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="swrep-btn swrep-btn--primary"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        report &&
        !validationError && (
          <>
            <ReportSummaryCards summary={report.summary} period={report.period} />
            <GlucoseTrendChart dailyTrend={report.dailyTrend} />
            <SlotBreakdown slotBreakdown={report.slotBreakdown} />
            <ReportReadingsTable
              readings={report.readings}
              periodLabel={report.period.label}
            />
          </>
        )
      )}
    </div>
  )
}

export default Reports
