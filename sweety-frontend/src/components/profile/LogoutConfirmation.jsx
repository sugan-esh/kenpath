import { useEffect } from 'react'
import { LogOut, X } from 'lucide-react'

export function LogoutConfirmation({ isOpen, onCancel, onConfirm }) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onCancel])

  if (!isOpen) {
    return null
  }

  return (
    <div
      className="swp-modal-overlay"
      role="presentation"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="swp-logout-title"
        aria-describedby="swp-logout-desc"
        className="swp-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="swp-modal__top">
          <span className="swp-modal__icon" aria-hidden="true">
            <LogOut size={20} strokeWidth={2} />
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="swp-icon-btn"
            aria-label="Close confirmation dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <h3 id="swp-logout-title" className="swp-modal__title">
          Log out of Sweety?
        </h3>
        <p id="swp-logout-desc" className="swp-modal__text">
          You will be signed out of your account on this device and redirected to the
          login page. You can sign back in anytime.
        </p>

        <div className="swp-modal__actions">
          <button
            type="button"
            onClick={onCancel}
            className="swp-btn swp-btn--secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="swp-btn swp-btn--danger"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default LogoutConfirmation
