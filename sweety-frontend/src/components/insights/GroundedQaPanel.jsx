import { useState } from 'react'
import { MessageSquareText } from 'lucide-react'

export function GroundedQaPanel({ quickQuestions }) {
  const [selectedId, setSelectedId] = useState(
    () => quickQuestions?.[0]?.id || null,
  )

  if (!quickQuestions || quickQuestions.length === 0) {
    return null
  }

  const active =
    quickQuestions.find((q) => q.id === selectedId) || quickQuestions[0]

  return (
    <section className="swi-qa-card" aria-labelledby="swi-qa-title">
      <div className="swi-qa-card__header">
        <span className="swi-qa-card__icon" aria-hidden="true">
          <MessageSquareText size={18} />
        </span>
        <div>
          <h2 id="swi-qa-title" className="swi-qa-card__title">
            Ask About Your Trends
          </h2>
          <p className="swi-qa-card__subtitle">
            Instant answers grounded directly in your recorded readings for this window.
          </p>
        </div>
      </div>

      <div className="swi-qa-chips" role="tablist" aria-label="Guided questions">
        {quickQuestions.map((item) => {
          const isSelected = item.id === active.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedId(item.id)}
              className={`swi-qa-chip ${isSelected ? 'is-active' : ''}`}
            >
              {item.question}
            </button>
          )
        })}
      </div>

      <div className="swi-qa-answer" role="tabpanel">
        <p className="swi-qa-answer__question">{active.question}</p>
        <p className="swi-qa-answer__text">{active.answer}</p>
      </div>
    </section>
  )
}

export default GroundedQaPanel
