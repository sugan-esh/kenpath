import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { fetchInsights, sendInsightChat } from '../services/analyticsService.js'
import AiChatPanel from '../components/insights/AiChatPanel.jsx'
import './AiInsights.css'

const WINDOWS = [7, 14, 30, 90]

const CONFIDENCE_TEXT = {
  high: 'High reliability',
  moderate: 'Moderate reliability',
  low: 'Limited data',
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

  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState('')
  const msgCounterRef = useRef(0)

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
            'Unable to load AI Insights context right now.',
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
    setChatError('')
    setCopied(false)
  }

  const handleRetry = () => {
    setLoading(true)
    setLoadError('')
    setReloadCount((c) => c + 1)
  }

  const handleSendMessage = useCallback(
    async (text) => {
      setChatError('')
      const userId = `u-${++msgCounterRef.current}`
      const nextUserMsg = { id: userId, role: 'user', text }

      const historyPayload = messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }))

      setMessages((prev) => [...prev, nextUserMsg])
      setSending(true)

      try {
        const res = await sendInsightChat({
          message: text,
          days,
          history: historyPayload,
        })
        const botId = `a-${++msgCounterRef.current}`
        setMessages((prev) => [
          ...prev,
          {
            id: botId,
            role: 'assistant',
            text: res.reply,
            source: res.source,
            model: res.model,
          },
        ])
      } catch (error) {
        if (error?.response?.status === 401) {
          logout()
          navigate('/login', { replace: true })
          return
        }
        setChatError(
          error?.response?.data?.message ||
            'Could not send message. Please try again.',
        )
      } finally {
        setSending(false)
      }
    },
    [days, logout, messages, navigate],
  )

  const handleClearChat = () => {
    setMessages([])
    setChatError('')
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
            Sweety AI · Powered by Gemini
          </span>
          <h1 className="swi-title">AI Insights</h1>
          <p className="swi-subtitle">
            Chat with Sweety AI about your glucose trends, reading patterns, or how to use the app.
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

      {loading ? (
        <div className="swi-state-card" role="status" aria-live="polite">
          <Loader2 size={24} className="swi-spinner" aria-hidden="true" />
          <p className="swi-state-card__text">Loading your glucose context...</p>
        </div>
      ) : loadError ? (
        <div className="swi-state-card" role="alert">
          <span className="swi-state-card__icon is-error" aria-hidden="true">
            <AlertCircle size={22} />
          </span>
          <h2 className="swi-state-card__title">Could not load AI Insights</h2>
          <p className="swi-state-card__text">{loadError}</p>
          <button type="button" onClick={handleRetry} className="swi-btn swi-btn--primary">
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        data && (
          <div className="swi-layout">
            {/* Left: Simple AI Chatbot */}
            <AiChatPanel
              messages={messages}
              sending={sending}
              error={chatError}
              aiEnabled={Boolean(data.aiEnabled)}
              windowDays={days}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
            />

            {/* Right: Live Data Context Sidebar */}
            <aside className="swi-sidebar" aria-label="Live data context">
              {data.safetyAlerts.length > 0 && (
                <div className="swi-safety-box" role="alert">
                  <ShieldAlert size={18} className="swi-safety-box__icon" aria-hidden="true" />
                  <div>
                    <p className="swi-safety-box__title">Threshold Alert</p>
                    <p className="swi-safety-box__text">
                      {data.safetyAlerts[0].title}. Please review with a healthcare professional.
                    </p>
                  </div>
                </div>
              )}

              <section className="swi-side-card">
                <h2 className="swi-side-card__title">Context Window ({days}d)</h2>
                <p className="swi-side-card__sub">
                  {data.window.startDate} to {data.window.endDate}
                </p>

                <dl className="swi-mini-stats">
                  <div className="swi-mini-stat">
                    <dt>Average</dt>
                    <dd>
                      {data.stats.average !== null ? `${data.stats.average} mg/dL` : '—'}
                    </dd>
                  </div>
                  <div className="swi-mini-stat">
                    <dt>Time in Range</dt>
                    <dd>
                      {data.stats.count > 0 ? `${data.distribution.inRange.percent}%` : '—'}
                    </dd>
                  </div>
                  <div className="swi-mini-stat">
                    <dt>Logged</dt>
                    <dd>
                      {data.stats.count} / {data.window.expectedReadings}
                    </dd>
                  </div>
                  <div className="swi-mini-stat">
                    <dt>Confidence</dt>
                    <dd>{CONFIDENCE_TEXT[data.window.confidence]}</dd>
                  </div>
                </dl>
              </section>

              <section className="swi-side-card">
                <h2 className="swi-side-card__title">Detected Patterns</h2>
                <ul className="swi-pattern-list">
                  {data.insights.slice(0, 4).map((item) => (
                    <li key={item.id} className={`swi-pattern-item is-${item.priority}`}>
                      <p className="swi-pattern-item__title">{item.title}</p>
                      <p className="swi-pattern-item__ev">{item.evidence}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="swi-side-card">
                <h2 className="swi-side-card__title">Share with Doctor</h2>
                <p className="swi-side-card__sub">
                  Copy a quick summary or export a formatted PDF from Reports.
                </p>
                <div className="swi-side-actions">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="swi-btn swi-btn--secondary swi-btn--full"
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copied ? 'Summary Copied' : 'Copy Summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/reports')}
                    className="swi-btn swi-btn--primary swi-btn--full"
                  >
                    <FileText size={15} />
                    <span>Open Reports</span>
                  </button>
                </div>
              </section>

              <div className="swi-disclaimer" role="note">
                <ShieldCheck size={16} className="swi-disclaimer__icon" aria-hidden="true" />
                <span>
                  Informational only — not a medical diagnosis or treatment advice. Always consult
                  your healthcare professional for clinical decisions.
                </span>
              </div>
            </aside>
          </div>
        )
      )}
    </div>
  )
}

export default AiInsights
