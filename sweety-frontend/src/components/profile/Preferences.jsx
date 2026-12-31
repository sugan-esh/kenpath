import { useState } from 'react'
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Droplets,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react'

function PreferenceToggle({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}) {
  return (
    <div className="swp-pref-row">
      <div className="swp-pref-row__copy">
        <label htmlFor={id} className="swp-pref-row__label">
          {label}
        </label>
        <p className="swp-pref-row__desc">{description}</p>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`swp-switch ${checked ? 'is-on' : ''}`}
      >
        <span className="swp-switch__thumb" aria-hidden="true" />
      </button>
    </div>
  )
}

export function Preferences({ profile, onUpdatePreferences }) {
  const [savingKey, setSavingKey] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const preferences = profile?.preferences || {}
  const glucoseUnit = preferences.glucoseUnit || 'mg/dL'
  const emailNotifications = Boolean(preferences.emailNotifications)
  const dailyReadingReminder = Boolean(preferences.dailyReadingReminder)

  const handleToggle = async (key, nextValue) => {
    setFeedback(null)
    setSavingKey(key)

    try {
      await onUpdatePreferences({ [key]: nextValue })
      setFeedback({
        type: 'success',
        message: 'Preference saved.',
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Could not save your preference. Please try again.',
      })
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <section className="swp-card" aria-labelledby="swp-preferences-title">
      <div className="swp-card__header">
        <div>
          <h3 id="swp-preferences-title" className="swp-card__title">
            Preferences
          </h3>
          <p className="swp-card__subtitle">
            Customize how Sweety displays measurements and reminders.
          </p>
        </div>
        <span className="swp-card__icon" aria-hidden="true">
          <SlidersHorizontal size={18} strokeWidth={1.9} />
        </span>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`swp-alert swp-alert--${feedback.type}`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={17} className="swp-alert__icon" aria-hidden="true" />
          ) : (
            <AlertCircle size={17} className="swp-alert__icon" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="swp-prefs-list">
        <div className="swp-pref-row">
          <div className="swp-pref-row__copy">
            <span className="swp-pref-row__label swp-pref-row__label--icon">
              <Droplets size={15} aria-hidden="true" />
              Glucose measurement unit
            </span>
            <p className="swp-pref-row__desc">
              Standard measurement unit used for all blood glucose readings in Sweety.
            </p>
          </div>
          <span className="swp-unit-badge" aria-label={`Current unit: ${glucoseUnit}`}>
            {glucoseUnit}
          </span>
        </div>

        <PreferenceToggle
          id="swp-pref-notifications"
          label="Email notifications"
          description="Save your preference for account updates and periodic summary notifications."
          checked={emailNotifications}
          disabled={Boolean(savingKey)}
          onChange={(val) => handleToggle('emailNotifications', val)}
        />

        <PreferenceToggle
          id="swp-pref-daily-reminder"
          label="Daily reading reminder"
          description="Save your preference for daily blood glucose logging reminders."
          checked={dailyReadingReminder}
          disabled={Boolean(savingKey)}
          onChange={(val) => handleToggle('dailyReadingReminder', val)}
        />

        {savingKey && (
          <p className="swp-saving-note">
            <Loader2 size={14} className="swp-spinner" aria-hidden="true" />
            Saving preference...
          </p>
        )}

        <p className="swp-pref-footnote">
          <Bell size={13} aria-hidden="true" />
          <span>Preferences are stored on your account. Email delivery is not yet enabled.</span>
        </p>
      </div>
    </section>
  )
}

export default Preferences
