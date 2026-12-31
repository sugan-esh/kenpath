const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const PHONE_PATTERN = /^[+]?[\d\s().-]+$/
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128
const ALLOWED_GLUCOSE_UNITS = ['mg/dL']

function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isValidCalendarDate(dateStr) {
  if (!DATE_PATTERN.test(dateStr)) {
    return false
  }
  const [year, month, day] = dateStr.split('-').map(Number)
  if (year < 1900) {
    return false
  }
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

function validateProfileUpdate(body) {
  const payload = body && typeof body === 'object' ? body : {}
  const errors = {}
  const updates = {}

  const hasName = hasOwn(payload, 'fullName') || hasOwn(payload, 'name')
  if (hasName) {
    const rawName = hasOwn(payload, 'fullName') ? payload.fullName : payload.name
    const name = typeof rawName === 'string' ? rawName.trim() : ''
    if (!name) {
      errors.fullName = 'Full name is required.'
    } else if (name.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    } else if (name.length > 100) {
      errors.fullName = 'Full name must be 100 characters or fewer.'
    } else {
      updates.name = name
    }
  }

  if (hasOwn(payload, 'email')) {
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
    if (!email) {
      errors.email = 'Email address is required.'
    } else if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
      errors.email = 'Please enter a valid email address.'
    } else {
      updates.email = email
    }
  }

  const hasPhone = hasOwn(payload, 'phoneNumber') || hasOwn(payload, 'phone_number')
  if (hasPhone) {
    const rawPhone = hasOwn(payload, 'phoneNumber') ? payload.phoneNumber : payload.phone_number
    if (rawPhone === null || rawPhone === '') {
      updates.phone_number = null
    } else if (typeof rawPhone !== 'string') {
      errors.phoneNumber = 'Phone number must be text.'
    } else {
      const phone = rawPhone.trim()
      if (!phone) {
        updates.phone_number = null
      } else {
        const digitCount = phone.replace(/\D/g, '').length
        if (!PHONE_PATTERN.test(phone) || digitCount < 7 || digitCount > 15 || phone.length > 30) {
          errors.phoneNumber = 'Please enter a valid phone number (7–15 digits).'
        } else {
          updates.phone_number = phone
        }
      }
    }
  }

  const hasDob = hasOwn(payload, 'dateOfBirth') || hasOwn(payload, 'date_of_birth')
  if (hasDob) {
    const rawDob = hasOwn(payload, 'dateOfBirth') ? payload.dateOfBirth : payload.date_of_birth
    if (rawDob === null || rawDob === '') {
      updates.date_of_birth = null
    } else if (typeof rawDob !== 'string') {
      errors.dateOfBirth = 'Date of birth must be a valid YYYY-MM-DD date.'
    } else {
      const dob = rawDob.trim()
      if (!dob) {
        updates.date_of_birth = null
      } else if (!isValidCalendarDate(dob)) {
        errors.dateOfBirth = 'Please enter a valid date of birth.'
      } else if (dob > getTodayDateString()) {
        errors.dateOfBirth = 'Date of birth cannot be in the future.'
      } else {
        updates.date_of_birth = dob
      }
    }
  }

  const prefsSource =
    payload.preferences && typeof payload.preferences === 'object' ? payload.preferences : {}

  const hasGlucoseUnit =
    hasOwn(payload, 'glucoseUnit') || hasOwn(prefsSource, 'glucoseUnit')
  if (hasGlucoseUnit) {
    const rawUnit = hasOwn(payload, 'glucoseUnit')
      ? payload.glucoseUnit
      : prefsSource.glucoseUnit
    if (typeof rawUnit !== 'string' || !ALLOWED_GLUCOSE_UNITS.includes(rawUnit)) {
      errors.glucoseUnit = 'Only mg/dL is supported as the glucose measurement unit.'
    } else {
      updates.glucose_unit = rawUnit
    }
  }

  const hasEmailNotif =
    hasOwn(payload, 'emailNotifications') || hasOwn(prefsSource, 'emailNotifications')
  if (hasEmailNotif) {
    const rawValue = hasOwn(payload, 'emailNotifications')
      ? payload.emailNotifications
      : prefsSource.emailNotifications
    if (typeof rawValue !== 'boolean') {
      errors.emailNotifications = 'Email notifications preference must be true or false.'
    } else {
      updates.email_notifications = rawValue
    }
  }

  const hasDailyReminder =
    hasOwn(payload, 'dailyReadingReminder') || hasOwn(prefsSource, 'dailyReadingReminder')
  if (hasDailyReminder) {
    const rawValue = hasOwn(payload, 'dailyReadingReminder')
      ? payload.dailyReadingReminder
      : prefsSource.dailyReadingReminder
    if (typeof rawValue !== 'boolean') {
      errors.dailyReadingReminder = 'Daily reading reminder preference must be true or false.'
    } else {
      updates.daily_reading_reminder = rawValue
    }
  }

  if (Object.keys(errors).length === 0 && Object.keys(updates).length === 0) {
    errors.form = 'Please provide at least one valid profile field to update.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    updates,
  }
}

function validateChangePassword(body) {
  const payload = body && typeof body === 'object' ? body : {}
  const errors = {}

  const currentPassword =
    typeof payload.currentPassword === 'string' ? payload.currentPassword : ''
  const newPassword =
    typeof payload.newPassword === 'string' ? payload.newPassword : ''
  const hasConfirm =
    hasOwn(payload, 'confirmPassword') || hasOwn(payload, 'confirmNewPassword')
  const confirmPassword = hasOwn(payload, 'confirmNewPassword')
    ? typeof payload.confirmNewPassword === 'string'
      ? payload.confirmNewPassword
      : ''
    : typeof payload.confirmPassword === 'string'
      ? payload.confirmPassword
      : ''

  if (!currentPassword) {
    errors.currentPassword = 'Current password is required.'
  }

  if (!newPassword) {
    errors.newPassword = 'New password is required.'
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  } else if (newPassword.length > MAX_PASSWORD_LENGTH) {
    errors.newPassword = `New password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`
  } else if (currentPassword && newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from your current password.'
  }

  if (hasConfirm && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Confirm password must match the new password.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      currentPassword,
      newPassword,
    },
  }
}

module.exports = {
  MIN_PASSWORD_LENGTH,
  ALLOWED_GLUCOSE_UNITS,
  validateProfileUpdate,
  validateChangePassword,
}
