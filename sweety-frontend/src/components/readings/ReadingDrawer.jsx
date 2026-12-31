import { useEffect, useState } from 'react'
import { Calendar, Clock, Droplets, X } from 'lucide-react'
import {
  MAX_GLUCOSE_VALUE,
  MIN_GLUCOSE_VALUE,
  TIME_SLOTS,
  getTodayDateString,
  validateReadingForm,
} from '../../constants/readings.js'

export function ReadingDrawer({
  isOpen,
  mode = 'create',
  initialValues,
  isSubmitting = false,
  apiError = '',
  onClose,
  onSubmit,
}) {
  const today = getTodayDateString()
  const [values, setValues] = useState({
    readingDate: initialValues?.readingDate || today,
    timeSlot: initialValues?.timeSlot || TIME_SLOTS[0].value,
    value: initialValues?.value !== undefined ? String(initialValues.value) : '',
  })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) {
    return null
  }

  const handleFieldChange = (field, nextValue) => {
    const nextValues = { ...values, [field]: nextValue }
    setValues(nextValues)
    if (touched[field]) {
      const nextErrors = validateReadingForm(nextValues)
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }))
    }
  }

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const nextErrors = validateReadingForm(values)
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateReadingForm(values)
    setErrors(validationErrors)
    setTouched({
      readingDate: true,
      timeSlot: true,
      value: true,
    })

    if (Object.keys(validationErrors).length > 0 || isSubmitting) {
      return
    }

    await onSubmit({
      readingDate: values.readingDate,
      timeSlot: values.timeSlot,
      value: Number(values.value.trim()),
    })
  }

  const isEdit = mode === 'edit'

  return (
    <div className="swr-drawer-overlay" role="presentation" onClick={() => !isSubmitting && onClose()}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="swr-drawer-title"
        className="swr-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="swr-drawer__handle" aria-hidden="true" />

        <div className="swr-drawer__header">
          <div>
            <h2 id="swr-drawer-title" className="swr-drawer__title">
              {isEdit ? 'Edit Reading' : 'Add Reading'}
            </h2>
            <p className="swr-drawer__subtitle">
              {isEdit
                ? 'Update the date, slot, or glucose value for this record.'
                : 'Log a blood glucose measurement for one of your daily slots.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="swr-icon-btn"
            aria-label="Close reading form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="swr-drawer__form">
          {apiError && (
            <div role="alert" className="swr-alert swr-alert--error">
              {apiError}
            </div>
          )}

          {/* Reading Date */}
          <div className="swr-field">
            <label htmlFor="swr-reading-date" className="swr-label">
              Reading date
            </label>
            <div className={`swr-input-wrap ${errors.readingDate ? 'is-error' : ''}`}>
              <Calendar size={17} className="swr-input-icon" aria-hidden="true" />
              <input
                id="swr-reading-date"
                name="readingDate"
                type="date"
                max={today}
                value={values.readingDate}
                onChange={(e) => handleFieldChange('readingDate', e.target.value)}
                onBlur={() => handleFieldBlur('readingDate')}
                aria-invalid={Boolean(errors.readingDate)}
                className="swr-input"
                required
              />
            </div>
            {errors.readingDate && (
              <p className="swr-field-error" role="alert">
                {errors.readingDate}
              </p>
            )}
          </div>

          {/* Time Slot */}
          <div className="swr-field">
            <label htmlFor="swr-time-slot" className="swr-label">
              Time slot
            </label>
            <div className={`swr-input-wrap ${errors.timeSlot ? 'is-error' : ''}`}>
              <Clock size={17} className="swr-input-icon" aria-hidden="true" />
              <select
                id="swr-time-slot"
                name="timeSlot"
                value={values.timeSlot}
                onChange={(e) => handleFieldChange('timeSlot', e.target.value)}
                onBlur={() => handleFieldBlur('timeSlot')}
                aria-invalid={Boolean(errors.timeSlot)}
                className="swr-input swr-select"
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
            {errors.timeSlot && (
              <p className="swr-field-error" role="alert">
                {errors.timeSlot}
              </p>
            )}
          </div>

          {/* Glucose Value */}
          <div className="swr-field">
            <label htmlFor="swr-glucose-value" className="swr-label">
              Glucose value (mg/dL)
            </label>
            <div className={`swr-input-wrap ${errors.value ? 'is-error' : ''}`}>
              <Droplets size={17} className="swr-input-icon" aria-hidden="true" />
              <input
                id="swr-glucose-value"
                name="value"
                type="number"
                inputMode="numeric"
                min={MIN_GLUCOSE_VALUE}
                max={MAX_GLUCOSE_VALUE}
                step="1"
                placeholder="e.g., 105"
                value={values.value}
                onChange={(e) => handleFieldChange('value', e.target.value)}
                onBlur={() => handleFieldBlur('value')}
                aria-invalid={Boolean(errors.value)}
                className="swr-input swr-input--unit"
                required
              />
              <span className="swr-input-unit" aria-hidden="true">
                mg/dL
              </span>
            </div>
            <p className="swr-field-hint">
              Enter a whole number between {MIN_GLUCOSE_VALUE} and {MAX_GLUCOSE_VALUE} mg/dL.
            </p>
            {errors.value && (
              <p className="swr-field-error" role="alert">
                {errors.value}
              </p>
            )}
          </div>

          <div className="swr-drawer__actions">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="swr-btn swr-btn--secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="swr-btn swr-btn--primary"
            >
              {isSubmitting
                ? isEdit
                  ? 'Saving changes...'
                  : 'Saving reading...'
                : isEdit
                  ? 'Save Changes'
                  : 'Save Reading'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  )
}

export default ReadingDrawer
