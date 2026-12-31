import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { fetchInsights } from '../services/analyticsService.js'
import InsightCard from '../components/insights/InsightCard.jsx'
import GroundedQaPanel from '../components/insights/GroundedQaPanel.jsx'
import './AiInsights.css'

const WINDOWS = [7, 14, 30, 90]

const CONFIDENCE_TEXT = {
  high: 'High reliability',
  moderate: 'Moderate reliability',
  low: 'Limited data — log more readings',
}

export function AiInsights() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [days, setDays] = useState(14)
  const [reloadCount, setReloadCount] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true

    fetchInsights(days)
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
            'Unable to generate insights right now.',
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
    setCopied(false)
  }

  const handleRetry = () => {
    setLoading(true)
    setLoadError('')
    setReloadCount((c) => c + 1)
  }

  const handleCopySummary = async () => {
    if (!data?.clinicianSummary) return
    try {
      await navigator.clipboard.writeText(data.clinicianSummary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="swi-page">
      <div className="swi-header">
        <div>
          <span className="swi-badge">
            <Sparkles size={13} aria-hidden="true" />
            Explainable Pattern Analysis
          </span>
          <h1 className="swi-title">AI Insights</h1>
          <p className="swi-subtitle">
            Clear, observational explanations grounded strictly in your logged blood glucose readings.
          </p>
        </div>

        <div className="swi-window-toggle" role="tablist" aria-label="Analysis window">
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={days === w}
              onClick={() => handleWindowChange(w)}
              className={`swi-window-btn ${days === w ? 'is-active' : ''}`}
            >
              {w}d
            </button>
          ))}
        </div>
      </div>

      {/* Non-diagnostic clinical disclaimer */}
      <div className="swi-disclaimer" role="note">
        <ShieldCheck size={17} className="swi-disclaimer__icon" aria-hidden="true" />
        <span>
          <strong>Informational only:</strong> These insights summarize trends from your logged
          readings using deterministic clinical reference rules. They are not a medical diagnosis
          or treatment recommendation — consult your healthcare professional before adjusting care.
        </span>
      </div>

      {loading ? (
        <div className="swi-state-card" role="status" aria-live="polite">
          <Loader2 size={24} className="swi-spinner" aria-hidden="true" />
          <p className="swi-state-card__text">Analyzing your glucose patterns...</p>
        </div>
      ) : loadError ? (
        <div className="swi-state-card" role="alert">
          <span className="swi-state-card__icon is-error" aria-hidden="true">
            <AlertCircle size={22} />
          </span>
          <h2 className="swi-state-card__title">Could not load insights</h2>
          <p className="swi-state-card__text">{loadError}</p>
          <button type="button" onClick={handleRetry} className="swi-btn swi-btn--primary">
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        data && (
          <>
            {/* Reliability & Window Context Strip */}
            <section className="swi-context-strip" aria-label="Analysis window summary">
              <div className="swi-context-item">
                <span className="swi-context-item__label">Window</span>
                <strong className="swi-context-item__val">
                  {data.window.startDate} to {data.window.endDate}
                </strong>
              </div>
              <div className="swi-context-item">
                <span className="swi-context-item__label">Readings Analyzed</span>
                <strong className="swi-context-item__val">
                  {data.stats.count} / {data.window.expectedReadings} ({data.window.coveragePercent}%)
                </strong>
              </div>
              <div className="swi-context-item">
                <span className="swi-context-item__label">Signal Confidence</span>
                <strong className={`swi-confidence-pill is-${data.window.confidence}`}>
                  {CONFIDENCE_TEXT[data.window.confidence]}
                </strong>
              </div>
            </section>

            {/* Insight Cards Grid */}
            <section className="swi-insights-grid" aria-label="Generated glucose insights">
              {data.insights.map((insight) => (
                <InsightCard key={insight.id} insight={insight} />
              ))}
            </section>

            {/* Grounded Interactive Q&A */}
            <GroundedQaPanel
              key={data.window.days}
              quickQuestions={data.quickQuestions}
            />

            {/* Doctor Visit Prep Summary */}
            <section className="swi-summary-card" aria-labelledby="swi-summary-title">
              <div className="swi-summary-card__header">
                <div>
                  <h2 id="swi-summary-title" className="swi-summary-card__title">
                    Doctor Visit Prep Summary
                  </h2>
                  <p className="swi-summary-card__subtitle">
                    Copy this concise note or export a formatted PDF report to share with your clinician.
                  </p>
                </div>

                <div className="swi-summary-card__actions">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="swi-btn swi-btn--secondary"
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copied ? 'Copied' : 'Copy Summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/reports')}
                    className="swi-btn swi-btn--primary"
                  >
                    <FileText size={15} />
                    <span>Open Reports</span>
                  </button>
                </div>
              </div>

              <pre className="swi-summary-pre">{data.clinicianSummary}</pre>
            </section>
          </>
        )
      )}
    </div>
  )
}

export default AiInsights
