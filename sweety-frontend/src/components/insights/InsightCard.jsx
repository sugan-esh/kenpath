import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

const PRIORITY_META = {
  high: {
    label: 'Safety priority',
    icon: ShieldAlert,
    className: 'is-critical',
  },
  attention: {
    label: 'Worth noticing',
    icon: AlertTriangle,
    className: 'is-attention',
  },
  positive: {
    label: 'Going well',
    icon: CheckCircle2,
    className: 'is-positive',
  },
  info: {
    label: 'Pattern note',
    icon: Info,
    className: 'is-info',
  },
}

const CONFIDENCE_LABELS = {
  high: 'High confidence',
  moderate: 'Moderate confidence',
  low: 'Limited data',
}

export function InsightCard({ insight }) {
  const meta = PRIORITY_META[insight.priority] || PRIORITY_META.info
  const Icon = meta.icon

  return (
    <article className={`swi-card ${meta.className}`}>
      <div className="swi-card__top">
        <span className={`swi-priority-badge ${meta.className}`}>
          <Icon size={14} strokeWidth={2.1} aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
        <span className="swi-confidence">
          <Sparkles size={12} aria-hidden="true" />
          {CONFIDENCE_LABELS[insight.confidence] || 'Pattern summary'}
        </span>
      </div>

      <h3 className="swi-card__title">{insight.title}</h3>
      <p className="swi-card__explanation">{insight.explanation}</p>

      <div className="swi-evidence">
        <span className="swi-evidence__label">Why this appeared</span>
        <p className="swi-evidence__text">{insight.evidence}</p>
      </div>

      {insight.suggestion && (
        <div className="swi-suggestion">
          <Lightbulb size={15} className="swi-suggestion__icon" aria-hidden="true" />
          <p className="swi-suggestion__text">{insight.suggestion}</p>
        </div>
      )}
    </article>
  )
}

export default InsightCard
