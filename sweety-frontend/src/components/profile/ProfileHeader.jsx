import { Calendar, Mail, Pencil } from 'lucide-react'

function getInitials(fullName, email) {
  const source = (fullName || '').trim()
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return parts[0].slice(0, 2).toUpperCase()
  }
  const emailName = (email || '').split('@')[0]
  return emailName ? emailName.slice(0, 2).toUpperCase() : 'U'
}

function formatMemberSince(dateValue) {
  if (!dateValue) return ''
  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function ProfileHeader({ profile, isEditing, onEditClick }) {
  const fullName = profile?.fullName || profile?.name || ''
  const email = profile?.email || ''
  const accountStatus = profile?.accountStatus || 'Active'
  const initials = getInitials(fullName, email)
  const memberSince = formatMemberSince(profile?.createdAt)

  return (
    <section className="swp-card swp-header-card" aria-label="Profile overview">
      <div className="swp-header-card__identity">
        <div className="swp-avatar" aria-hidden="true">
          {initials}
        </div>

        <div className="swp-header-card__info">
          <div className="swp-header-card__name-row">
            <h2 className="swp-header-card__name">{fullName}</h2>
            <span className="swp-status-badge">
              <span className="swp-status-badge__dot" aria-hidden="true" />
              {accountStatus}
            </span>
          </div>

          <div className="swp-header-card__meta">
            <span className="swp-meta-item">
              <Mail size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{email}</span>
            </span>
            {memberSince && (
              <span className="swp-meta-item">
                <Calendar size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>Member since {memberSince}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onEditClick}
        className="swp-btn swp-btn--primary swp-header-card__action"
      >
        <Pencil size={16} strokeWidth={2} aria-hidden="true" />
        <span>{isEditing ? 'Editing Profile' : 'Edit Profile'}</span>
      </button>
    </section>
  )
}

export default ProfileHeader
