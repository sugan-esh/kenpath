import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Gauge,
  HeartPulse,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { TIME_SLOT_MAP, formatShortDate } from '../constants/readings.js'
import { fetchDashboard } from '../services/analyticsService.js'
import TimeInRangeBar from '../components/dashboard/TimeInRangeBar.jsx'
import SlotPatternChart from '../components/dashboard/SlotPatternChart.jsx'
import TodayCheckInCard from '../components/dashboard/TodayCheckInCard.jsx'
import './Dashboard.css'

const WINDOWS = [7, 14, 30]

export function Dashboard({ onNavigateTab }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [days, setDays] = useState(14)
  const [reloadCount, setReloadCount] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true

    fetchDashboard(days)
      .then((res) => {
        if (!active) return
        setData(res)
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
            'Unable to load your dashboard right now.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [days, reloadCount, logout, navigate])

  const handleWindowChange = (nextDays) => {
    if (nextDays === days) return
    setDays(nextDays)
    setLoading(true)
    setLoadError('')
  }

  const handleRetry = () => {
    setLoading(true)
    setLoadError('')
    setReloadCount((c) => c + 1)
  }

  const firstName = (user?.fullName || user?.name || 'there').split(/\s+/)[0]

  const goReadings = () => {
    if (onNavigateTab) onNavigateTab('readings')
  }
  const goReports = () => navigate('/reports')
  const goInsights = () => navigate('/ai-insights')

  return (
    <div className="swd-page">
      <div className="swd-header">
        <div>
          <h1 className="swd-title">Welcome back, {firstName}</h1>
          <p className="swd-subtitle">
            {data?.window
              ? `Glucose overview · ${data.window.startDate} to ${data.window.endDate} (${data.window.days} days)`
              : 'Your daily blood glucose overview and safety-first summary.'}
          </p>
        </div>

        <div className="swd-header__actions">
          <div className="swd-window-toggle" role="tablist" aria-label="Dashboard window">
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                role="tab"
                aria-selected={days === w}
                onClick={() => handleWindowChange(w)}
                className={`swd-window-btn ${days === w ? 'is-active' : ''}`}
              >
                {w}d
              </button>
            ))}
          </div>

          <button type="button" onClick={goReports} className="swd-btn swd-btn--secondary">
            <BarChart3 size={15} aria-hidden="true" />
            <span>Reports</span>
          </button>
          <button type="button" onClick={goReadings} className="swd-btn swd-btn--primary">
            <Plus size={16} aria-hidden="true" />
            <span>Log Reading</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="swd-card swd-state-card" role="status" aria-live="polite">
          <Loader2 size={24} className="swd-spinner" aria-hidden="true" />
          <p className="swd-state-card__text">Loading your glucose overview...</p>
        </div>
      ) : loadError ? (
        <div className="swd-card swd-state-card" role="alert">
          <span className="swd-state-card__icon is-error" aria-hidden="true">
            <AlertCircle size={22} />
          </span>
          <h2 className="swd-state-card__title">Could not load dashboard</h2>
          <p className="swd-state-card__text">{loadError}</p>
          <button type="button" onClick={handleRetry} className="swd-btn swd-btn--primary">
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        data && (
          <>
            {/* Priority 1: Deterministic Safety Banners */}
            {data.safetyAlerts.length > 0 && (
              <div className="swd-alerts-stack" role="alert">
                {data.safetyAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`swd-safety-banner ${alert.severity === 'critical' ? 'is-critical' : 'is-warning'}`}
                  >
                    <ShieldAlert size={20} className="swd-safety-banner__icon" aria-hidden="true" />
                    <div>
                      <p className="swd-safety-banner__title">{alert.title}</p>
                      <p className="swd-safety-banner__text">{alert.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Low coverage trust notice */}
            {data.stats.count > 0 && data.window.coveragePercent < 50 && (
              <div className="swd-coverage-note" role="status">
                <AlertCircle size={16} aria-hidden="true" />
                <span>
                  Data coverage is <strong>{data.window.coveragePercent}%</strong> (
                  {data.stats.count} of {data.window.expectedReadings} slots logged). Log more
                  readings for higher-confidence trends and GMI estimates.
                </span>
              </div>
            )}

            {/* KPI Summary Row */}
            <section className="swd-kpi-grid" aria-label="Key glucose indicators">
              <article className="swd-kpi-card">
                <div className="swd-kpi-card__top">
                  <span className="swd-kpi-card__label">Time in Range</span>
                  <span className="swd-kpi-card__icon" aria-hidden="true">
                    <HeartPulse size={16} />
                  </span>
                </div>
                <p className="swd-kpi-card__value">
                  {data.stats.count > 0 ? `${data.distribution.inRange.percent}%` : '—'}
                </p>
                <p className="swd-kpi-card__meta">
                  Target: ≥ 70% (70–180 mg/dL)
                </p>
              </article>

              <article className="swd-kpi-card">
                <div className="swd-kpi-card__top">
                  <span className="swd-kpi-card__label">Average Glucose</span>
                  <span className="swd-kpi-card__icon" aria-hidden="true">
                    <Activity size={16} />
                  </span>
                </div>
                <p className="swd-kpi-card__value">
                  {data.stats.average !== null ? (
                    <>
                      {data.stats.average} <span>mg/dL</span>
                    </>
                  ) : (
                    '—'
                  )}
                </p>
                <p className="swd-kpi-card__meta">
                  {data.averageDelta !== null && data.previousStats.count >= 3 ? (
                    <span className="swd-delta">
                      {data.averageDelta > 0 ? (
                        <ArrowUpRight size={13} aria-hidden="true" />
                      ) : data.averageDelta < 0 ? (
                        <ArrowDownRight size={13} aria-hidden="true" />
                      ) : null}
                      {data.averageDelta > 0
                        ? `+${data.averageDelta}`
                        : data.averageDelta}{' '}
                      mg/dL vs prev {data.window.days}d
                    </span>
                  ) : (
                    `Range: ${data.stats.min ?? '—'}–${data.stats.max ?? '—'} mg/dL`
                  )}
                </p>
              </article>

              <article className="swd-kpi-card">
                <div className="swd-kpi-card__top">
                  <span className="swd-kpi-card__label">GMI Estimate</span>
                  <span className="swd-kpi-card__icon" aria-hidden="true">
                    <TrendingUp size={16} />
                  </span>
                </div>
                <p className="swd-kpi-card__value">
                  {data.stats.gmiPercent !== null ? `${data.stats.gmiPercent}%` : '—'}
                </p>
                <p className="swd-kpi-card__meta">
                  {data.stats.gmiPercent !== null
                    ? 'ADA formula estimate (not lab A1C)'
                    : 'Needs 7+ readings in window'}
                </p>
              </article>

              <article className="swd-kpi-card">
                <div className="swd-kpi-card__top">
                  <span className="swd-kpi-card__label">Variability (CV%)</span>
                  <span className="swd-kpi-card__icon" aria-hidden="true">
                    <Gauge size={16} />
                  </span>
                </div>
                <p className="swd-kpi-card__value">
                  {data.stats.cvPercent !== null && data.stats.count >= 2
                    ? `${data.stats.cvPercent}%`
                    : '—'}
                </p>
                <p className="swd-kpi-card__meta">
                  Target: &lt; 36% · Coverage: {data.window.coveragePercent}%
                </p>
              </article>
            </section>

            {/* Time in Range Bar */}
            <TimeInRangeBar distribution={data.distribution} />

            {/* Two-column Main Section */}
            <div className="swd-main-grid">
              <div className="swd-main-col">
                <SlotPatternChart slotPatterns={data.slotPatterns} />

                <section className="swd-card" aria-labelledby="swd-recent-title">
                  <div className="swd-card__header">
                    <div>
                      <h2 id="swd-recent-title" className="swd-card__title">
                        Recent Readings
                      </h2>
                      <p className="swd-card__subtitle">
                        Your latest logged blood glucose values.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={goReadings}
                      className="swd-link-btn"
                    >
                      <span>View all</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>

                  {data.recentReadings.length === 0 ? (
                    <div className="swd-empty-inline">
                      No readings yet. Click &ldquo;Log Reading&rdquo; to add your first entry.
                    </div>
                  ) : (
                    <ul className="swd-recent-list">
                      {data.recentReadings.map((reading) => {
                        const meta = TIME_SLOT_MAP[reading.timeSlot]
                        const Icon = meta?.icon
                        return (
                          <li key={reading.id} className="swd-recent-item">
                            <div className="swd-recent-item__left">
                              <span className="swd-recent-item__icon" aria-hidden="true">
                                {Icon && <Icon size={15} />}
                              </span>
                              <div>
                                <p className="swd-recent-item__slot">{reading.timeSlotLabel}</p>
                                <p className="swd-recent-item__date">
                                  {formatShortDate(reading.readingDate)}
                                </p>
                              </div>
                            </div>
                            <span className="swd-recent-item__val">
                              {reading.value} <small>mg/dL</small>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>
              </div>

              <div className="swd-main-col">
                <TodayCheckInCard
                  todayCheckIn={data.todayCheckIn}
                  onLogReading={goReadings}
                />

                <section className="swd-card" aria-labelledby="swd-insights-teaser-title">
                  <div className="swd-card__header">
                    <div>
                      <h2 id="swd-insights-teaser-title" className="swd-card__title">
                        Top Insights
                      </h2>
                      <p className="swd-card__subtitle">
                        Explainable pattern notes from your readings.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={goInsights}
                      className="swd-link-btn"
                    >
                      <span>Open AI Insights</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="swd-teaser-list">
                    {data.topInsights.map((insight) => (
                      <div key={insight.id} className="swd-teaser-item">
                        <span className="swd-teaser-item__icon" aria-hidden="true">
                          <Sparkles size={15} />
                        </span>
                        <div>
                          <p className="swd-teaser-item__title">{insight.title}</p>
                          <p className="swd-teaser-item__text">{insight.explanation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}

export default Dashboard
