import { useMemo, useState } from 'react'
import {
  Activity,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  HeartPulse,
  Lock,
  Mail,
  TrendingUp,
  User,
} from 'lucide-react'
import './Register.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const BENEFITS = [
  {
    icon: Activity,
    text: 'Track daily glucose readings.',
  },
  {
    icon: TrendingUp,
    text: 'Understand your glucose trends.',
  },
  {
    icon: FileText,
    text: 'Keep your health records organized.',
  },
]

function evaluatePasswordStrength(password) {
  if (!password) {
    return { score: 0, label: '', tone: 'empty', hint: 'Use at least 8 characters.' }
  }

  let score = 0
  if (password.length >= 8) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  // Keep length requirement authoritative so short passwords never appear "Strong"
  if (password.length < 8) {
    return {
      score: 1,
      label: 'Weak',
      tone: 'weak',
      hint: 'Add more characters (minimum 8 required).',
    }
  }

  if (score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      tone: 'weak',
      hint: 'Try mixing uppercase letters, numbers, or symbols.',
    }
  }
  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      tone: 'fair',
      hint: 'Add a number or symbol for stronger protection.',
    }
  }
  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      tone: 'good',
      hint: 'Solid password. Add a symbol to make it strong.',
    }
  }
  return {
    score: 4,
    label: 'Strong',
    tone: 'strong',
    hint: 'Great password strength.',
  }
}

function validateValues(values) {
  const errors = {}
  const trimmedName = values.fullName.trim()
  const trimmedEmail = values.email.trim()

  if (!trimmedName) {
    errors.fullName = 'Full name is required.'
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Please enter at least 2 characters.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (!values.agreeTerms) {
    errors.agreeTerms = 'Please accept the Terms of Service and Privacy Policy.'
  }

  return errors
}

function GlucoseIllustration() {
  return (
    <div className="sweety-illustration" aria-hidden="true">
      <svg
        viewBox="0 0 420 236"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="sweety-illustration__svg"
      >
        {/* Ambient backing card shadow shape */}
        <rect
          x="26"
          y="22"
          width="368"
          height="196"
          rx="18"
          fill="#FFFFFF"
          stroke="#DCE9E3"
          strokeWidth="1.5"
        />

        {/* Card header */}
        <rect x="48" y="42" width="112" height="10" rx="5" fill="#183B35" fillOpacity="0.82" />
        <rect x="48" y="59" width="76" height="7" rx="3.5" fill="#71857E" fillOpacity="0.45" />

        {/* Calm status pill */}
        <rect x="292" y="40" width="80" height="24" rx="12" fill="#E8F5F0" />
        <circle cx="306" cy="52" r="4" fill="#176B5B" />
        <rect x="316" y="49" width="42" height="6" rx="3" fill="#176B5B" fillOpacity="0.85" />

        {/* Subtle divider */}
        <line x1="48" y1="82" x2="372" y2="82" stroke="#E8F5F0" strokeWidth="1.5" />

        {/* Chart reference guide lines */}
        <line x1="48" y1="112" x2="372" y2="112" stroke="#DCE9E3" strokeDasharray="4 5" strokeWidth="1" />
        <line x1="48" y1="142" x2="372" y2="142" stroke="#DCE9E3" strokeDasharray="4 5" strokeWidth="1" />
        <line x1="48" y1="172" x2="372" y2="172" stroke="#DCE9E3" strokeWidth="1.2" />

        {/* Calm target-range band */}
        <rect x="48" y="108" width="324" height="44" rx="8" fill="#A7DCCB" fillOpacity="0.22" />

        {/* Soft area fill under glucose curve */}
        <path
          d="M54 148 C82 146, 98 119, 128 124 C156 129, 174 140, 206 130 C236 120, 254 108, 286 116 C318 124, 338 112, 366 104 L366 172 L54 172 Z"
          fill="#A7DCCB"
          fillOpacity="0.32"
        />

        {/* Smooth glucose trend line */}
        <path
          d="M54 148 C82 146, 98 119, 128 124 C156 129, 174 140, 206 130 C236 120, 254 108, 286 116 C318 124, 338 112, 366 104"
          stroke="#176B5B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Reading data points */}
        <circle cx="54" cy="148" r="4" fill="#FFFFFF" stroke="#176B5B" strokeWidth="2.2" />
        <circle cx="128" cy="124" r="4" fill="#FFFFFF" stroke="#176B5B" strokeWidth="2.2" />
        <circle cx="206" cy="130" r="4" fill="#FFFFFF" stroke="#176B5B" strokeWidth="2.2" />
        <circle cx="286" cy="116" r="4" fill="#FFFFFF" stroke="#176B5B" strokeWidth="2.2" />
        <circle cx="366" cy="104" r="7" fill="#A7DCCB" fillOpacity="0.6" />
        <circle cx="366" cy="104" r="4" fill="#176B5B" />

        {/* Subtle bottom metric strip */}
        <rect x="48" y="186" width="66" height="14" rx="7" fill="#E8F5F0" />
        <rect x="58" y="191" width="46" height="4" rx="2" fill="#176B5B" fillOpacity="0.5" />

        <rect x="128" y="186" width="76" height="14" rx="7" fill="#E8F5F0" />
        <rect x="138" y="191" width="56" height="4" rx="2" fill="#71857E" fillOpacity="0.45" />

        <rect x="218" y="186" width="62" height="14" rx="7" fill="#E8F5F0" />
        <rect x="228" y="191" width="42" height="4" rx="2" fill="#71857E" fillOpacity="0.45" />

        {/* Floating accent metric badge (top-right overlap) */}
        <g>
          <rect
            x="294"
            y="8"
            width="108"
            height="46"
            rx="12"
            fill="#176B5B"
          />
          <circle cx="316" cy="31" r="11" fill="#FFFFFF" fillOpacity="0.16" />
          <path
            d="M310.5 31H313.2L315 26.8L317.4 35L319.2 31H321.5"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="334" y="22" width="48" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.92" />
          <rect x="334" y="33" width="32" height="5" rx="2.5" fill="#A7DCCB" fillOpacity="0.9" />
        </g>

        {/* Small floating wellness node (bottom-left) */}
        <g>
          <rect
            x="10"
            y="162"
            width="44"
            height="44"
            rx="13"
            fill="#FFFFFF"
            stroke="#A7DCCB"
            strokeWidth="1.5"
          />
          <path
            d="M32 192.2L25.4 185.9C22.9 183.5 23 179.4 25.6 177.2C27.9 175.2 31 176.2 32 178.3C33 176.2 36.1 175.2 38.4 177.2C41 179.4 41.1 183.5 38.6 185.9L32 192.2Z"
            fill="#E8F5F0"
            stroke="#176B5B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  )
}

/**
 * Sweety – Blood Glucose Tracker Registration Page.
 *
 * Props:
 * - onRegister (optional): async (payload: { fullName, email, password }) => void
 *   Hook for integrating with the future Node.js Express API (e.g. POST /api/auth/register).
 * - onSignInClick (optional): () => void
 *   Optional handler for navigating to the Sign In page.
 * - signInHref (optional): string
 *   Fallback URL for the Sign In link (defaults to "/login").
 */
export function Register({ onRegister, onSignInClick, signInHref = '/login' }) {
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  })
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitFeedback, setSubmitFeedback] = useState(null)

  const errors = useMemo(() => validateValues(values), [values])
  const strength = useMemo(() => evaluatePasswordStrength(values.password), [values.password])
  const isFormValid = Object.keys(errors).length === 0

  const handleChange = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }))
    if (submitFeedback) {
      setSubmitFeedback(null)
    }
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
      agreeTerms: true,
    })

    if (!isFormValid || isSubmitting) {
      return
    }

    const payload = {
      fullName: values.fullName.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
    }

    setIsSubmitting(true)
    setSubmitFeedback(null)

    try {
      if (typeof onRegister === 'function') {
        await onRegister(payload)
        setSubmitFeedback({
          type: 'success',
          message: 'Your account has been created successfully.',
        })
      } else {
        // Ready for future Node.js Express API integration:
        // await axios.post('/api/auth/register', payload)
        await new Promise((resolve) => setTimeout(resolve, 450))
        setSubmitFeedback({
          type: 'success',
          message:
            'Details validated and ready. Connect the Express API endpoint to complete account creation.',
        })
      }
    } catch (error) {
      setSubmitFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          error?.message ||
          'Something went wrong while creating your account. Please try again.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSignIn = (event) => {
    if (typeof onSignInClick === 'function') {
      event.preventDefault()
      onSignInClick()
    }
  }

  const showError = (field) => touched[field] && errors[field]

  return (
    <main className="sweety-register">
      {/* LEFT SECTION — 45% Brand & Value Panel */}
      <section className="sweety-brand-panel" aria-label="About Sweety">
        <div className="sweety-decor sweety-decor--top" aria-hidden="true" />
        <div className="sweety-decor sweety-decor--bottom" aria-hidden="true" />
        <div className="sweety-decor sweety-decor--ring" aria-hidden="true" />

        <div className="sweety-brand-panel__inner">
          {/* Logo */}
          <a href="/" className="sweety-logo" style={{ textDecoration: 'none' }}>
            <span className="sweety-logo__mark" aria-hidden="true">
              <HeartPulse size={21} strokeWidth={2.1} />
            </span>
            <span className="sweety-logo__text">Sweety</span>
          </a>

          {/* Messaging */}
          <div className="sweety-brand-copy">
            <h1 className="sweety-brand-copy__heading">
              Take control of your health, one reading at a time.
            </h1>
            <p className="sweety-brand-copy__subtitle">
              Track daily blood glucose levels effortlessly, spot meaningful patterns over time, and
              stay confident in your everyday health routine.
            </p>
          </div>

          {/* Healthcare Illustration */}
          <GlucoseIllustration />

          {/* Benefits */}
          <ul className="sweety-benefits" aria-label="Key benefits">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon
              return (
                <li key={benefit.text} className="sweety-benefit-item">
                  <span className="sweety-benefit-item__icon" aria-hidden="true">
                    <Icon size={17} strokeWidth={2} />
                  </span>
                  <span className="sweety-benefit-item__text">{benefit.text}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* RIGHT SECTION — 55% Registration Form Panel */}
      <section className="sweety-form-panel" aria-label="Create account form">
        <div className="sweety-form-card">
          <header className="sweety-form-header">
            <h2 className="sweety-form-header__title">Create your account</h2>
            <p className="sweety-form-header__subtitle">
              Start your journey towards better health tracking.
            </p>
          </header>

          {submitFeedback && (
            <div
              role={submitFeedback.type === 'error' ? 'alert' : 'status'}
              className={`sweety-feedback sweety-feedback--${submitFeedback.type}`}
            >
              {submitFeedback.type === 'success' && (
                <CheckCircle2 size={18} className="sweety-feedback__icon" aria-hidden="true" />
              )}
              <span>{submitFeedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="sweety-form">
            {/* Full Name */}
            <div className="sweety-field">
              <label htmlFor="sweety-fullname" className="sweety-label">
                Full name
              </label>
              <div className={`sweety-input-wrap ${showError('fullName') ? 'is-error' : ''}`}>
                <User size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={values.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  onBlur={() => handleBlur('fullName')}
                  aria-invalid={Boolean(showError('fullName'))}
                  aria-describedby={showError('fullName') ? 'sweety-fullname-error' : undefined}
                  className="sweety-input"
                  required
                />
              </div>
              {showError('fullName') && (
                <p id="sweety-fullname-error" className="sweety-error" role="alert">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div className="sweety-field">
              <label htmlFor="sweety-email" className="sweety-label">
                Email address
              </label>
              <div className={`sweety-input-wrap ${showError('email') ? 'is-error' : ''}`}>
                <Mail size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  aria-invalid={Boolean(showError('email'))}
                  aria-describedby={showError('email') ? 'sweety-email-error' : undefined}
                  className="sweety-input"
                  required
                />
              </div>
              {showError('email') && (
                <p id="sweety-email-error" className="sweety-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="sweety-field">
              <label htmlFor="sweety-password" className="sweety-label">
                Password
              </label>
              <div className={`sweety-input-wrap ${showError('password') ? 'is-error' : ''}`}>
                <Lock size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  aria-invalid={Boolean(showError('password'))}
                  aria-describedby="sweety-password-strength"
                  className="sweety-input sweety-input--has-toggle"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="sweety-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              <div id="sweety-password-strength" className="sweety-strength" aria-live="polite">
                <div className="sweety-strength__bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((segment) => (
                    <span
                      key={segment}
                      className={`sweety-strength__bar ${
                        segment <= strength.score ? `is-${strength.tone}` : ''
                      }`}
                    />
                  ))}
                </div>
                <div className="sweety-strength__meta">
                  <span className="sweety-strength__hint">{strength.hint}</span>
                  {strength.label && (
                    <span className={`sweety-strength__label is-${strength.tone}`}>
                      {strength.label}
                    </span>
                  )}
                </div>
              </div>

              {showError('password') && (
                <p className="sweety-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="sweety-field">
              <label htmlFor="sweety-confirm-password" className="sweety-label">
                Confirm password
              </label>
              <div
                className={`sweety-input-wrap ${showError('confirmPassword') ? 'is-error' : ''}`}
              >
                <Lock size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={values.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  aria-invalid={Boolean(showError('confirmPassword'))}
                  aria-describedby={
                    showError('confirmPassword') ? 'sweety-confirm-error' : undefined
                  }
                  className="sweety-input sweety-input--has-toggle"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="sweety-toggle-btn"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {showError('confirmPassword') && (
                <p id="sweety-confirm-error" className="sweety-error" role="alert">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Terms Checkbox */}
            <div className="sweety-field sweety-field--checkbox">
              <label className="sweety-checkbox">
                <input
                  type="checkbox"
                  name="agreeTerms"
                  checked={values.agreeTerms}
                  onChange={(e) => {
                    handleChange('agreeTerms', e.target.checked)
                    setTouched((prev) => ({ ...prev, agreeTerms: true }))
                  }}
                  className="sweety-checkbox__input"
                  required
                />
                <span className="sweety-checkbox__box" aria-hidden="true">
                  {values.agreeTerms && <Check size={13} strokeWidth={3} />}
                </span>
                <span className="sweety-checkbox__label">
                  I agree to the{' '}
                  <a href="#terms" className="sweety-link" onClick={(e) => e.preventDefault()}>
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="#privacy" className="sweety-link" onClick={(e) => e.preventDefault()}>
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              {showError('agreeTerms') && (
                <p className="sweety-error" role="alert">
                  {errors.agreeTerms}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="sweety-submit-btn"
            >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          {/* Footer Link */}
          <p className="sweety-footer-prompt">
            Already have an account?{' '}
            <a href={signInHref} onClick={handleSignIn} className="sweety-link sweety-link--bold">
              Sign in
            </a>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Register
