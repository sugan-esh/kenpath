import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Loader2, LogOut, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import {
  getUserProfile,
  updateUserProfile,
} from '../services/profileService.js'
import ProfileHeader from '../components/profile/ProfileHeader.jsx'
import PersonalInformation from '../components/profile/PersonalInformation.jsx'
import ChangePassword from '../components/profile/ChangePassword.jsx'
import Preferences from '../components/profile/Preferences.jsx'
import LogoutConfirmation from '../components/profile/LogoutConfirmation.jsx'
import './Profile.css'

export function Profile() {
  const { updateUser, logout } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  const fetchProfileData = useCallback(async () => {
    const data = await getUserProfile()
    return data.user
  }, [])

  useEffect(() => {
    let active = true

    fetchProfileData()
      .then((userData) => {
        if (!active) return
        setProfile(userData)
        updateUser(userData)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        if (error?.response?.status === 401) {
          logout()
          navigate('/login', { replace: true })
          return
        }
        setLoadError(
          error?.response?.data?.message ||
            'Unable to load your profile right now. Please try again.',
        )
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchProfileData, logout, navigate, updateUser])

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const userData = await fetchProfileData()
      setProfile(userData)
      updateUser(userData)
    } catch (error) {
      if (error?.response?.status === 401) {
        logout()
        navigate('/login', { replace: true })
        return
      }
      setLoadError(
        error?.response?.data?.message ||
          'Unable to load your profile right now. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [fetchProfileData, logout, navigate, updateUser])

  const handleSavePersonalInfo = useCallback(
    async (payload) => {
      const data = await updateUserProfile(payload)
      setProfile(data.user)
      updateUser(data.user, data.token)
      setIsEditing(false)
      return data
    },
    [updateUser],
  )

  const handleUpdatePreferences = useCallback(
    async (partialPrefs) => {
      const data = await updateUserProfile({ preferences: partialPrefs })
      setProfile(data.user)
      updateUser(data.user, data.token)
      return data
    },
    [updateUser],
  )

  const handleConfirmLogout = useCallback(() => {
    setShowLogoutModal(false)
    logout()
    navigate('/login', { replace: true })
  }, [logout, navigate])

  if (loading) {
    return (
      <div className="swp-page">
        <div className="swp-page-header">
          <h1 className="swp-page-title">Profile</h1>
          <p className="swp-page-subtitle">
            Manage your personal details, security, and tracking preferences.
          </p>
        </div>

        <div className="swp-card swp-loading-card" role="status" aria-live="polite">
          <Loader2 size={24} className="swp-spinner swp-spinner--primary" aria-hidden="true" />
          <p className="swp-loading-card__text">Loading your profile...</p>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="swp-page">
        <div className="swp-page-header">
          <h1 className="swp-page-title">Profile</h1>
          <p className="swp-page-subtitle">
            Manage your personal details, security, and tracking preferences.
          </p>
        </div>

        <div className="swp-card swp-error-card" role="alert">
          <span className="swp-error-card__icon" aria-hidden="true">
            <AlertCircle size={22} />
          </span>
          <h2 className="swp-error-card__title">Could not load profile</h2>
          <p className="swp-error-card__text">{loadError}</p>
          <button
            type="button"
            onClick={loadProfile}
            className="swp-btn swp-btn--primary"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="swp-page">
      <div className="swp-page-header">
        <h1 className="swp-page-title">Profile</h1>
        <p className="swp-page-subtitle">
          Manage your personal details, security, and tracking preferences.
        </p>
      </div>

      <ProfileHeader
        profile={profile}
        isEditing={isEditing}
        onEditClick={() => setIsEditing(true)}
      />

      <div className="swp-layout-grid">
        <div className="swp-layout-col">
          <PersonalInformation
            profile={profile}
            isEditing={isEditing}
            onStartEdit={() => setIsEditing(true)}
            onCancelEdit={() => setIsEditing(false)}
            onSave={handleSavePersonalInfo}
          />

          <Preferences
            profile={profile}
            onUpdatePreferences={handleUpdatePreferences}
          />
        </div>

        <div className="swp-layout-col">
          <ChangePassword />

          <section className="swp-card swp-actions-card" aria-labelledby="swp-actions-title">
            <div className="swp-actions-card__copy">
              <h3 id="swp-actions-title" className="swp-card__title">
                Account Actions
              </h3>
              <p className="swp-card__subtitle">
                Signing out clears your session token from this browser and protects
                your health records on shared devices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="swp-btn swp-btn--danger-outline swp-btn--full-mobile"
            >
              <LogOut size={16} strokeWidth={2} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </section>
        </div>
      </div>

      <LogoutConfirmation
        isOpen={showLogoutModal}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  )
}

export default Profile
