import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Droplets,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import ReadingsModule from './readings/ReadingsModule.jsx'
import Dashboard from '../pages/Dashboard.jsx'
import Reports from '../pages/Reports.jsx'
import AiInsights from '../pages/AiInsights.jsx'
import Profile from '../pages/Profile.jsx'
import './Home.css'

const FEATURES = [
  {
    icon: Activity,
    title: 'Daily Glucose Tracking',
    description:
      'Log fasting, pre-meal, and post-meal readings effortlessly in a calm, distraction-free workspace.',
  },
  {
    icon: TrendingUp,
    title: 'Clear Trend Insights',
    description:
      'Review how your glucose readings evolve across days and weeks to understand what works best for you.',
  },
  {
    icon: FileText,
    title: 'Organized Health Records',
    description:
      'Keep your personal readings and notes structured in one secure place whenever you need to revisit them.',
  },
]

const WORKSPACE_TABS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    description: 'Daily overview and glucose statistics.',
    emptyTitle: 'No dashboard data yet',
    emptyMessage: 'Your daily overview and glucose statistics will appear here once readings are added.',
  },
  {
    id: 'readings',
    label: 'Readings',
    icon: Droplets,
    description: 'Add, view, edit and delete readings.',
    emptyTitle: 'No readings recorded yet',
    emptyMessage: 'This section is ready for adding, viewing, editing, and deleting your glucose readings.',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    description: 'Daily, month-to-date and monthly reports.',
    emptyTitle: 'No reports available yet',
    emptyMessage: 'Daily, month-to-date, and monthly reports will appear here as your records grow.',
  },
  {
    id: 'ai-insights',
    label: 'AI Insights',
    icon: Sparkles,
    description: 'AI-generated glucose trend explanations.',
    emptyTitle: 'No AI insights yet',
    emptyMessage: 'AI-generated explanations of your glucose trends will appear here once data is available.',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: User,
    description: 'Personal details and account settings.',
    emptyTitle: 'Profile section is empty',
    emptyMessage: 'Personal details and account settings will be configured here.',
  },
]

function HeroPreviewCard() {
  return (
    <div className="sweety-home-preview" aria-hidden="true">
      <div className="sweety-home-preview__header">
        <div>
          <p className="sweety-home-preview__label">Overview</p>
          <h3 className="sweety-home-preview__title">Glucose Trend</h3>
        </div>
        <span className="sweety-home-preview__pill">
          <span className="sweety-home-preview__dot" />
          In calm view
        </span>
      </div>

      <svg
        viewBox="0 0 420 170"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="sweety-home-preview__svg"
      >
        <line x1="20" y1="36" x2="400" y2="36" stroke="#DCE9E3" strokeDasharray="4 5" strokeWidth="1" />
        <line x1="20" y1="84" x2="400" y2="84" stroke="#DCE9E3" strokeDasharray="4 5" strokeWidth="1" />
        <line x1="20" y1="132" x2="400" y2="132" stroke="#DCE9E3" strokeWidth="1.2" />

        <rect x="20" y="42" width="380" height="60" rx="10" fill="#A7DCCB" fillOpacity="0.22" />

        <path
          d="M28 102 C68 98, 92 60, 134 66 C176 72, 200 92, 244 76 C288 60, 324 52, 392 44 L392 132 L28 132 Z"
          fill="#A7DCCB"
          fillOpacity="0.3"
        />
        <path
          d="M28 102 C68 98, 92 60, 134 66 C176 72, 200 92, 244 76 C288 60, 324 52, 392 44"
          stroke="#176B5B"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {[
          [28, 102],
          [134, 66],
          [244, 76],
          [392, 44],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="4.5"
            fill={idx === 3 ? '#176B5B' : '#FFFFFF'}
            stroke="#176B5B"
            strokeWidth="2.4"
          />
        ))}
      </svg>

      <div className="sweety-home-preview__footer">
        <span>Morning</span>
        <span>Midday</span>
        <span>Evening</span>
        <span>Night</span>
      </div>
    </div>
  )
}

export function Home({ activeTabOverride = null }) {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [activeTabId, setActiveTabId] = useState(
    () => location.state?.tab || 'dashboard',
  )

  const displayName = user?.fullName || user?.name || 'there'
  const effectiveTabId = activeTabOverride || activeTabId
  const activeTab =
    WORKSPACE_TABS.find((tab) => tab.id === effectiveTabId) || WORKSPACE_TABS[0]
  const ActiveTabIcon = activeTab.icon

  const handleTabSelect = (tabId) => {
    if (tabId === 'profile') {
      navigate('/profile')
      return
    }
    if (tabId === 'reports') {
      navigate('/reports')
      return
    }
    if (tabId === 'ai-insights') {
      navigate('/ai-insights')
      return
    }
    setActiveTabId(tabId)
    if (activeTabOverride) {
      navigate('/', { state: { tab: tabId } })
    }
  }

  return (
    <div className="sweety-home">
      {/* Top Navigation Bar */}
      <header className="sweety-home-nav">
        <div className="sweety-home-nav__inner">
          <Link to="/" className="sweety-home-brand">
            <span className="sweety-home-brand__mark" aria-hidden="true">
              <HeartPulse size={20} strokeWidth={2.1} />
            </span>
            <span className="sweety-home-brand__text">Sweety</span>
          </Link>

          <nav className="sweety-home-nav__actions" aria-label="Account navigation">
            {isAuthenticated ? (
              <>
                <Link to="/profile" className="sweety-user-chip">
                  <User size={15} aria-hidden="true" />
                  <span>{displayName}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="sweety-home-btn sweety-home-btn--ghost"
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="sweety-home-btn sweety-home-btn--ghost">
                  Sign in
                </Link>
                <Link to="/register" className="sweety-home-btn sweety-home-btn--primary">
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Workspace Tabs Bar (signed in) */}
        {isAuthenticated && (
          <div className="sweety-tabs-bar">
            <div className="sweety-tabs-bar__inner" role="tablist" aria-label="Sweety sections">
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon
                const isActive = tab.id === activeTab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    id={`sweety-tab-${tab.id}`}
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`sweety-panel-${tab.id}`}
                    onClick={() => handleTabSelect(tab.id)}
                    className={`sweety-tab ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon size={17} strokeWidth={2} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="sweety-home-main">
        {isAuthenticated ? (
          <section
            id={`sweety-panel-${activeTab.id}`}
            role="tabpanel"
            aria-labelledby={`sweety-tab-${activeTab.id}`}
            className="sweety-workspace"
          >
            {activeTab.id === 'dashboard' ? (
              <Dashboard onNavigateTab={handleTabSelect} />
            ) : activeTab.id === 'readings' ? (
              <ReadingsModule />
            ) : activeTab.id === 'reports' ? (
              <Reports />
            ) : activeTab.id === 'ai-insights' ? (
              <AiInsights />
            ) : activeTab.id === 'profile' ? (
              <Profile />
            ) : (
              <>
                <div className="sweety-workspace__header">
                  <h1 className="sweety-workspace__title">{activeTab.label}</h1>
                  <p className="sweety-workspace__subtitle">{activeTab.description}</p>
                </div>

                <div className="sweety-empty-state">
                  <span className="sweety-empty-state__icon" aria-hidden="true">
                    <ActiveTabIcon size={26} strokeWidth={1.8} />
                  </span>
                  <h2 className="sweety-empty-state__title">{activeTab.emptyTitle}</h2>
                  <p className="sweety-empty-state__text">{activeTab.emptyMessage}</p>
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            <section className="sweety-home-hero" aria-label="Welcome to Sweety">
              <div className="sweety-home-hero__copy">
                <span className="sweety-home-badge">
                  <HeartPulse size={15} aria-hidden="true" />
                  Blood Glucose Tracker
                </span>
                <h1 className="sweety-home-hero__title">
                  Take control of your health, one reading at a time.
                </h1>
                <p className="sweety-home-hero__subtitle">
                  Sweety gives you a calm, organized way to log daily blood glucose readings,
                  understand your patterns over time, and keep your health records together.
                </p>

                <div className="sweety-home-hero__cta">
                  <Link
                    to="/register"
                    className="sweety-home-btn sweety-home-btn--primary sweety-home-btn--lg"
                  >
                    <span>Create Account</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="sweety-home-btn sweety-home-btn--outline sweety-home-btn--lg"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <div className="sweety-home-hero__visual">
                <HeroPreviewCard />
              </div>
            </section>

            <section className="sweety-home-features" aria-label="Why Sweety">
              <div className="sweety-home-grid">
                {FEATURES.map((item) => {
                  const Icon = item.icon
                  return (
                    <article key={item.title} className="sweety-home-card">
                      <span className="sweety-home-card__icon" aria-hidden="true">
                        <Icon size={20} strokeWidth={2} />
                      </span>
                      <h2 className="sweety-home-card__title">{item.title}</h2>
                      <p className="sweety-home-card__text">{item.description}</p>
                    </article>
                  )
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default Home
