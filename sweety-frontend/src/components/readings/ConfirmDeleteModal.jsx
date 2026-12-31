import { useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { TIME_SLOT_MAP, formatShortDate } from '../../constants/readings.js'

export function ConfirmDeleteModal({
  reading,
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!reading) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [reading, isDeleting, onCancel])

  if (!reading) {
    return null
  }

  const slotLabel = TIME_SLOT_MAP[reading.timeSlot]?.label || reading.timeSlot

  return (
    <div
      className="swr-modal-overlay"
      role="presentation"
      onClick={() => !isDeleting && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="swr-delete-title"
        aria-describedby="swr-delete-desc"
        className="swr-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="swr-modal__top">
          <span className="swr-modal__icon" aria-hidden="true">
            <AlertTriangle size={20} />
          </span>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="swr-icon-btn"
            aria-label="Close confirmation dialog"
          >
            <X size={18} />
          </button>
        </div>

        <h3 id="swr-delete-title" className="swr-modal__title">
          Delete this reading?
        </h3>
        <p id="swr-delete-desc" className="swr-modal__text">
          This will permanently remove your <strong>{slotLabel}</strong> reading of{' '}
          <strong>{reading.value} mg/dL</strong> on{' '}
          <strong>{formatShortDate(reading.readingDate)}</strong>. This action cannot be undone.
        </p>

        <div className="swr-modal__actions">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="swr-btn swr-btn--secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reading)}
            disabled={isDeleting}
            className="swr-btn swr-btn--danger"
          >
            {isDeleting ? 'Deleting...' : 'Delete Reading'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDeleteModal
