import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { changeUserPassword } from '../../services/profileService.js'

const INITIAL_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

const MIN_PASSWORD_LENGTH = 8

function validatePasswords(values) {
  const errors = {}

  if (!values.currentPassword) {
    errors.currentPassword = 'Current password is required.'
  }

  if (!values.newPassword) {
    errors.newPassword = 'New password is required.'
  } else if (values.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  } else if (values.currentPassword && values.newPassword === values.currentPassword) {
    errors.newPassword = 'New password must be different from your current password.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.'
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Confirm password must match the new password.'
  }

  return errors
}

function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  error,
  disabled,
  placeholder,
  autoComplete,
  hint,
}) {
  return (
    <div className="swp-field">
      <label htmlFor={id} className="swp-label">
        {label}
      </label>
      <div className={`swp-input-wrap ${error ? 'is-error' : ''}`}>
        <Lock size={17} className="swp-input-icon" aria-hidden="true" />
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className="swp-input swp-input--has-toggle"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          onClick={onToggleVisible}
          className="swp-toggle-btn"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="swp-field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="swp-field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function ChangePassword() {
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [visibility, setVisibility] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  })
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (field) => (event) => {
    const value = event.target.value
    setFormValues((prev) => ({ ...prev, [field]: value }))
    setFeedback(null)
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const toggleVisibility = (field) => {
    setVisibility((prev) => ({ ...prev, [field]: !prev[field] }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFeedback(null)

    const validationErrors = validatePasswords(formValues)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const response = await changeUserPassword({
        currentPassword: formValues.currentPassword,
        newPassword: formValues.newPassword,
        confirmPassword: formValues.confirmPassword,
      })
      setFormValues(INITIAL_FORM)
      setVisibility({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      })
      setFeedback({
        type: 'success',
        message: response?.message || 'Password updated successfully.',
      })
    } catch (error) {
      const serverData = error?.response?.data
      if (serverData?.errors && typeof serverData.errors === 'object') {
        setErrors(serverData.errors)
      }
      setFeedback({
        type: 'error',
        message:
          serverData?.message || 'Could not update your password. Please try again.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="swp-card" aria-labelledby="swp-security-title">
      <div className="swp-card__header">
        <div>
          <h3 id="swp-security-title" className="swp-card__title">
            Account Security
          </h3>
          <p className="swp-card__subtitle">
            Update your password regularly to keep your account protected.
          </p>
        </div>
        <span className="swp-card__icon" aria-hidden="true">
          <ShieldCheck size={19} strokeWidth={1.9} />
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

      <form onSubmit={handleSubmit} className="swp-form" noValidate>
        <PasswordInput
          id="swp-current-password"
          name="currentPassword"
          label="Current password"
          value={formValues.currentPassword}
          onChange={handleChange('currentPassword')}
          visible={visibility.currentPassword}
          onToggleVisible={() => toggleVisibility('currentPassword')}
          error={errors.currentPassword}
          disabled={isSubmitting}
          placeholder="Enter your current password"
          autoComplete="current-password"
        />

        <PasswordInput
          id="swp-new-password"
          name="newPassword"
          label="New password"
          value={formValues.newPassword}
          onChange={handleChange('newPassword')}
          visible={visibility.newPassword}
          onToggleVisible={() => toggleVisibility('newPassword')}
          error={errors.newPassword}
          disabled={isSubmitting}
          placeholder="Enter a new password"
          autoComplete="new-password"
          hint="Minimum 8 characters."
        />

        <PasswordInput
          id="swp-confirm-password"
          name="confirmPassword"
          label="Confirm new password"
          value={formValues.confirmPassword}
          onChange={handleChange('confirmPassword')}
          visible={visibility.confirmPassword}
          onToggleVisible={() => toggleVisibility('confirmPassword')}
          error={errors.confirmPassword}
          disabled={isSubmitting}
          placeholder="Re-enter your new password"
          autoComplete="new-password"
        />

        <div className="swp-form-actions">
          <button
            type="submit"
            disabled={isSubmitting}
            className="swp-btn swp-btn--primary swp-btn--full-mobile"
          >
            {isSubmitting && (
              <Loader2 size={16} className="swp-spinner" aria-hidden="true" />
            )}
            <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>
    </section>
  )
}

export default ChangePassword
