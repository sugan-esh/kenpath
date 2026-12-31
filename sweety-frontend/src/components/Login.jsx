import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Eye,
  EyeOff,
  FileText,
  HeartPulse,
  Lock,
  Mail,
  TrendingUp,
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

function validateLogin(values) {
  const errors = {}
  const trimmedEmail = values.email.trim()

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  }

  return errors
}

export function Login({ onLogin, registerHref = '/register' }) {
  const [values, setValues] = useState({
    email: '',
    password: '',
  })
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const errors = useMemo(() => validateLogin(values), [values])
  const isFormValid = Object.keys(errors).length === 0

  const handleChange = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }))
    if (submitError) {
      setSubmitError('')
    }
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setTouched({
      email: true,
      password: true,
    })

    if (!isFormValid || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      await onLogin({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          error?.message ||
          'Unable to sign in right now. Please check your credentials and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const showError = (field) => touched[field] && errors[field]

  return (
    <main className="sweety-register">
      {/* LEFT SECTION — 45% Brand Panel */}
      <section className="sweety-brand-panel" aria-label="About Sweety">
        <div className="sweety-decor sweety-decor--top" aria-hidden="true" />
        <div className="sweety-decor sweety-decor--bottom" aria-hidden="true" />
        <div className="sweety-decor sweety-decor--ring" aria-hidden="true" />

        <div className="sweety-brand-panel__inner">
          <Link to="/" className="sweety-logo" style={{ textDecoration: 'none' }}>
            <span className="sweety-logo__mark" aria-hidden="true">
              <HeartPulse size={21} strokeWidth={2.1} />
            </span>
            <span className="sweety-logo__text">Sweety</span>
          </Link>

          <div className="sweety-brand-copy">
            <h1 className="sweety-brand-copy__heading">
              Welcome back to calmer glucose tracking.
            </h1>
            <p className="sweety-brand-copy__subtitle">
              Sign in to review your daily readings, spot long-term trends, and keep your personal
              health records in one organized place.
            </p>
          </div>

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

      {/* RIGHT SECTION — 55% Sign In Form Panel */}
      <section className="sweety-form-panel" aria-label="Sign in form">
        <div className="sweety-form-card">
          <header className="sweety-form-header">
            <h2 className="sweety-form-header__title">Sign in to Sweety</h2>
            <p className="sweety-form-header__subtitle">
              Enter your email and password to continue to your home dashboard.
            </p>
          </header>

          {submitError && (
            <div role="alert" className="sweety-feedback sweety-feedback--error">
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="sweety-form">
            <div className="sweety-field">
              <label htmlFor="sweety-login-email" className="sweety-label">
                Email address
              </label>
              <div className={`sweety-input-wrap ${showError('email') ? 'is-error' : ''}`}>
                <Mail size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  aria-invalid={Boolean(showError('email'))}
                  aria-describedby={showError('email') ? 'sweety-login-email-error' : undefined}
                  className="sweety-input"
                  required
                />
              </div>
              {showError('email') && (
                <p id="sweety-login-email-error" className="sweety-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="sweety-field">
              <label htmlFor="sweety-login-password" className="sweety-label">
                Password
              </label>
              <div className={`sweety-input-wrap ${showError('password') ? 'is-error' : ''}`}>
                <Lock size={18} className="sweety-input-icon" aria-hidden="true" />
                <input
                  id="sweety-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  aria-invalid={Boolean(showError('password'))}
                  aria-describedby={
                    showError('password') ? 'sweety-login-password-error' : undefined
                  }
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
              {showError('password') && (
                <p id="sweety-login-password-error" className="sweety-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="sweety-submit-btn"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="sweety-footer-prompt">
            New to Sweety?{' '}
            <Link to={registerHref} className="sweety-link sweety-link--bold">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Login
