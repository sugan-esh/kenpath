import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  User,
} from 'lucide-react'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+]?[\d\s().-]+$/

function getTodayInputValue() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return ''
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const date = new Date(year, month - 1, day)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function buildInitialForm(profile) {
  return {
    fullName: profile?.fullName || profile?.name || '',
    email: profile?.email || '',
    phoneNumber: profile?.phoneNumber || '',
    dateOfBirth: profile?.dateOfBirth || '',
  }
}

function validateForm(values) {
  const errors = {}
  const fullName = values.fullName.trim()
  const email = values.email.trim()
  const phone = values.phoneNumber.trim()
  const dob = values.dateOfBirth.trim()

  if (!fullName) {
    errors.fullName = 'Full name is required.'
  } else if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name must be 100 characters or fewer.'
  }

  if (!email) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '').length
    if (!PHONE_PATTERN.test(phone) || digits < 7 || digits > 15 || phone.length > 30) {
      errors.phoneNumber = 'Please enter a valid phone number (7–15 digits).'
    }
  }

  if (dob) {
    const [year, month, day] = dob.split('-').map(Number)
    const parsed = new Date(year, month - 1, day)
    const isRealDate =
      year >= 1900 &&
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    if (!isRealDate) {
      errors.dateOfBirth = 'Please enter a valid date of birth.'
    } else if (dob > getTodayInputValue()) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.'
    }
  }

  return errors
}

function PersonalInfoForm({ profile, onCancel, onSave, onFeedback }) {
  const [formValues, setFormValues] = useState(() => buildInitialForm(profile))
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const nameInputRef = useRef(null)

  useEffect(() => {
    nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    nameInputRef.current?.focus()
  }, [])

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormValues((prev) => ({ ...prev, [field]: value }))
    onFeedback(null)
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleCancel = () => {
    onFeedback(null)
    onCancel()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    onFeedback(null)

    const validationErrors = validateForm(formValues)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const response = await onSave({
        fullName: formValues.fullName.trim(),
        email: formValues.email.trim().toLowerCase(),
        phoneNumber: formValues.phoneNumber.trim(),
        dateOfBirth: formValues.dateOfBirth.trim(),
      })
      onFeedback({
        type: 'success',
        message: response?.message || 'Personal information updated successfully.',
      })
    } catch (error) {
      const serverData = error?.response?.data
      if (serverData?.errors && typeof serverData.errors === 'object') {
        setErrors(serverData.errors)
      }
      onFeedback({
        type: 'error',
        message:
          serverData?.message || 'Could not update your profile. Please try again.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="swp-form" noValidate>
      <div className="swp-form-grid">
        <div className="swp-field">
          <label htmlFor="swp-full-name" className="swp-label">
            Full name <span className="swp-required">*</span>
          </label>
          <div className={`swp-input-wrap ${errors.fullName ? 'is-error' : ''}`}>
            <User size={17} className="swp-input-icon" aria-hidden="true" />
            <input
              ref={nameInputRef}
              id="swp-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              value={formValues.fullName}
              onChange={handleFieldChange('fullName')}
              disabled={isSubmitting}
              placeholder="Enter your full name"
              className="swp-input"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'swp-full-name-error' : undefined}
            />
          </div>
          {errors.fullName && (
            <p id="swp-full-name-error" className="swp-field-error">
              {errors.fullName}
            </p>
          )}
        </div>

        <div className="swp-field">
          <label htmlFor="swp-email" className="swp-label">
            Email address <span className="swp-required">*</span>
          </label>
          <div className={`swp-input-wrap ${errors.email ? 'is-error' : ''}`}>
            <Mail size={17} className="swp-input-icon" aria-hidden="true" />
            <input
              id="swp-email"
              name="email"
              type="email"
              autoComplete="email"
              value={formValues.email}
              onChange={handleFieldChange('email')}
              disabled={isSubmitting}
              placeholder="you@example.com"
              className="swp-input"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'swp-email-error' : undefined}
            />
          </div>
          {errors.email && (
            <p id="swp-email-error" className="swp-field-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="swp-field">
          <label htmlFor="swp-phone" className="swp-label">
            Phone number <span className="swp-optional">(optional)</span>
          </label>
          <div className={`swp-input-wrap ${errors.phoneNumber ? 'is-error' : ''}`}>
            <Phone size={17} className="swp-input-icon" aria-hidden="true" />
            <input
              id="swp-phone"
              name="phoneNumber"
              type="tel"
              autoComplete="tel"
              value={formValues.phoneNumber}
              onChange={handleFieldChange('phoneNumber')}
              disabled={isSubmitting}
              placeholder="+1 (555) 123-4567"
              className="swp-input"
              aria-invalid={Boolean(errors.phoneNumber)}
              aria-describedby={errors.phoneNumber ? 'swp-phone-error' : undefined}
            />
          </div>
          {errors.phoneNumber && (
            <p id="swp-phone-error" className="swp-field-error">
              {errors.phoneNumber}
            </p>
          )}
        </div>

        <div className="swp-field">
          <label htmlFor="swp-dob" className="swp-label">
            Date of birth <span className="swp-optional">(optional)</span>
          </label>
          <div className={`swp-input-wrap ${errors.dateOfBirth ? 'is-error' : ''}`}>
            <Calendar size={17} className="swp-input-icon" aria-hidden="true" />
            <input
              id="swp-dob"
              name="dateOfBirth"
              type="date"
              max={getTodayInputValue()}
              value={formValues.dateOfBirth}
              onChange={handleFieldChange('dateOfBirth')}
              disabled={isSubmitting}
              className="swp-input"
              aria-invalid={Boolean(errors.dateOfBirth)}
              aria-describedby={errors.dateOfBirth ? 'swp-dob-error' : undefined}
            />
          </div>
          {errors.dateOfBirth && (
            <p id="swp-dob-error" className="swp-field-error">
              {errors.dateOfBirth}
            </p>
          )}
        </div>
      </div>

      <div className="swp-form-actions">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSubmitting}
          className="swp-btn swp-btn--secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="swp-btn swp-btn--primary"
        >
          {isSubmitting && (
            <Loader2 size={16} className="swp-spinner" aria-hidden="true" />
          )}
          <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  )
}

export function PersonalInformation({
  profile,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSave,
}) {
  const [feedback, setFeedback] = useState(null)

  const displayName = profile?.fullName || profile?.name || 'Not added'
  const displayEmail = profile?.email || 'Not added'
  const displayPhone = profile?.phoneNumber || ''
  const displayDob = profile?.dateOfBirth ? formatDisplayDate(profile.dateOfBirth) : ''

  return (
    <section className="swp-card" aria-labelledby="swp-personal-info-title">
      <div className="swp-card__header">
        <div>
          <h3 id="swp-personal-info-title" className="swp-card__title">
            Personal Information
          </h3>
          <p className="swp-card__subtitle">
            Keep your contact details accurate and up to date.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setFeedback(null)
              onStartEdit()
            }}
            className="swp-btn swp-btn--secondary swp-btn--sm"
          >
            <Pencil size={14} strokeWidth={2} aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
        )}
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

      {isEditing ? (
        <PersonalInfoForm
          key={`${profile?.id || ''}-${profile?.updatedAt || ''}`}
          profile={profile}
          onCancel={onCancelEdit}
          onSave={onSave}
          onFeedback={setFeedback}
        />
      ) : (
        <dl className="swp-info-grid">
          <div className="swp-info-item">
            <dt className="swp-info-item__label">Full name</dt>
            <dd className="swp-info-item__value">{displayName}</dd>
          </div>
          <div className="swp-info-item">
            <dt className="swp-info-item__label">Email address</dt>
            <dd className="swp-info-item__value">{displayEmail}</dd>
          </div>
          <div className="swp-info-item">
            <dt className="swp-info-item__label">Phone number</dt>
            <dd
              className={`swp-info-item__value ${!displayPhone ? 'is-muted' : ''}`}
            >
              {displayPhone || 'Not added'}
            </dd>
          </div>
          <div className="swp-info-item">
            <dt className="swp-info-item__label">Date of birth</dt>
            <dd
              className={`swp-info-item__value ${!displayDob ? 'is-muted' : ''}`}
            >
              {displayDob || 'Not added'}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}

export default PersonalInformation
