import { Fragment, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react'

const STARTER_PROMPTS = [
  'Summarize my glucose trends',
  'Which time slot is highest on average?',
  'How do I export a PDF report?',
  'What should I ask my doctor?',
]

function renderInlineFormatting(text, keyPrefix) {
  // Safely render **bold** and `code` without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className="swi-chat-code">
          {part.slice(1, -1)}
        </code>
      )
    }
    return <Fragment key={key}>{part}</Fragment>
  })
}

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n')
  const blocks = []
  let listItems = []

  const flushList = (idx) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`list-${idx}`} className="swi-chat-list">
          {listItems.map((item, itemIdx) => (
            <li key={`li-${idx}-${itemIdx}`}>
              {renderInlineFormatting(item, `li-${idx}-${itemIdx}`)}
            </li>
          ))}
        </ul>,
      )
      listItems = []
    }
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim()
    if (!line) {
      flushList(idx)
      return
    }
    if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''))
      return
    }
    flushList(idx)
    blocks.push(
      <p key={`p-${idx}`} className="swi-chat-p">
        {renderInlineFormatting(line, `p-${idx}`)}
      </p>,
    )
  })
  flushList(lines.length)

  return <div className="swi-chat-rich">{blocks}</div>
}

export function AiChatPanel({
  messages,
  sending,
  error,
  aiEnabled,
  windowDays,
  onSendMessage,
  onClearChat,
}) {
  const [input, setInput] = useState('')
  const endRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  const submitMessage = (text) => {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setInput('')
    onSendMessage(trimmed)
    inputRef.current?.focus()
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitMessage(input)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitMessage(input)
    }
  }

  return (
    <section className="swi-chat-shell" aria-label="Sweety AI Chatbot">
      <div className="swi-chat-topbar">
        <div className="swi-chat-topbar__identity">
          <span className="swi-chat-topbar__avatar" aria-hidden="true">
            <Sparkles size={17} strokeWidth={2} />
          </span>
          <div>
            <h2 className="swi-chat-topbar__title">Sweety AI Assistant</h2>
            <p className="swi-chat-topbar__sub">
              {aiEnabled
                ? `Connected to Gemini · Reading your past ${windowDays} days`
                : `Local summary mode · Reading your past ${windowDays} days`}
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            disabled={sending}
            className="swi-chat-clear"
            aria-label="Clear conversation"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>New chat</span>
          </button>
        )}
      </div>

      <div className="swi-chat-thread" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="swi-chat-empty">
            <span className="swi-chat-empty__icon" aria-hidden="true">
              <Sparkles size={24} strokeWidth={1.8} />
            </span>
            <h3 className="swi-chat-empty__title">
              Ask me about your glucose or Sweety
            </h3>
            <p className="swi-chat-empty__text">
              I have access to your selected {windowDays}-day readings and know how every
              Sweety feature works — from logging slots to exporting PDF or CSV reports.
            </p>

            <div className="swi-starter-grid">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitMessage(prompt)}
                  className="swi-starter-btn"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="swi-chat-messages">
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              return (
                <div
                  key={msg.id}
                  className={`swi-msg ${isUser ? 'is-user' : 'is-assistant'}`}
                >
                  <span className="swi-msg__avatar" aria-hidden="true">
                    {isUser ? <User size={15} /> : <Sparkles size={15} />}
                  </span>

                  <div className="swi-msg__bubble">
                    {isUser ? (
                      <p className="swi-chat-p">{msg.text}</p>
                    ) : (
                      <FormattedMessage text={msg.text} />
                    )}
                    {!isUser && msg.source === 'fallback' && (
                      <span className="swi-msg__meta">
                        Generated locally (Gemini unavailable)
                      </span>
                    )}
                  </div>
                </div>
              )
            })}

            {sending && (
              <div className="swi-msg is-assistant">
                <span className="swi-msg__avatar" aria-hidden="true">
                  <Sparkles size={15} />
                </span>
                <div className="swi-msg__bubble swi-msg__bubble--thinking">
                  <Loader2 size={15} className="swi-spinner" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="swi-chat-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="swi-chat-composer">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          maxLength={1000}
          placeholder="Ask about your readings, trends, or how to use Sweety..."
          aria-label="Message Sweety AI"
          className="swi-chat-input"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="swi-chat-send"
          aria-label="Send message"
        >
          {sending ? (
            <Loader2 size={17} className="swi-spinner" aria-hidden="true" />
          ) : (
            <Send size={17} aria-hidden="true" />
          )}
        </button>
      </form>
    </section>
  )
}

export default AiChatPanel
