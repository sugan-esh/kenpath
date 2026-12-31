const TIME_SLOTS = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']
const TIME_SLOT_LABELS = {
  MORNING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
}

const MIN_GLUCOSE_VALUE = 40
const MAX_GLUCOSE_VALUE = 600
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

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
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

function parseReadingId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null
  }
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return null
  }
  return id
}

function validateReadingInput(body) {
  const errors = {}
  const readingDateRaw = body?.readingDate ?? body?.reading_date
  const timeSlotRaw = body?.timeSlot ?? body?.time_slot
  const valueRaw = body?.value

  const readingDate = typeof readingDateRaw === 'string' ? readingDateRaw.trim() : ''
  const timeSlot = typeof timeSlotRaw === 'string' ? timeSlotRaw.trim() : ''

  if (!readingDate) {
    errors.readingDate = 'Reading date is required.'
  } else if (!isValidCalendarDate(readingDate)) {
    errors.readingDate = 'Reading date must be a valid date in YYYY-MM-DD format.'
  } else if (readingDate > getTodayDateString()) {
    errors.readingDate = 'Future dates are not allowed.'
  }

  if (!timeSlot) {
    errors.timeSlot = 'Time slot is required.'
  } else if (!TIME_SLOTS.includes(timeSlot)) {
    errors.timeSlot = `Time slot must be one of: ${TIME_SLOTS.join(', ')}.`
  }

  let parsedValue = null
  if (valueRaw === undefined || valueRaw === null || valueRaw === '') {
    errors.value = 'Glucose value is required.'
  } else if (typeof valueRaw === 'boolean') {
    errors.value = `Glucose value must be an integer between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE}.`
  } else {
    const strValue = typeof valueRaw === 'number' ? String(valueRaw) : String(valueRaw).trim()
    if (!/^-?\d+$/.test(strValue)) {
      errors.value = 'Glucose value must be a whole number (integer).'
    } else {
      const numeric = Number(strValue)
      if (!Number.isSafeInteger(numeric) || numeric < MIN_GLUCOSE_VALUE || numeric > MAX_GLUCOSE_VALUE) {
        errors.value = `Glucose value must be an integer between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE}.`
      } else {
        parsedValue = numeric
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      readingDate,
      timeSlot,
      value: parsedValue,
    },
  }
}

function validateReadingFilters(query) {
  const errors = {}
  const dateRaw = query?.date
  const timeSlotRaw = query?.timeSlot ?? query?.time_slot
  const pageRaw = query?.page
  const limitRaw = query?.limit

  let date = null
  if (typeof dateRaw === 'string' && dateRaw.trim() !== '') {
    const trimmed = dateRaw.trim()
    if (!isValidCalendarDate(trimmed)) {
      errors.date = 'Date filter must be a valid date in YYYY-MM-DD format.'
    } else {
      date = trimmed
    }
  }

  let timeSlot = null
  if (typeof timeSlotRaw === 'string' && timeSlotRaw.trim() !== '') {
    const trimmed = timeSlotRaw.trim()
    if (!TIME_SLOTS.includes(trimmed)) {
      errors.timeSlot = `Time slot filter must be one of: ${TIME_SLOTS.join(', ')}.`
    } else {
      timeSlot = trimmed
    }
  }

  let page = 1
  if (pageRaw !== undefined && pageRaw !== '') {
    const parsedPage = Number(pageRaw)
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      errors.page = 'Page must be a positive integer.'
    } else {
      page = parsedPage
    }
  }

  let limit = 10
  if (limitRaw !== undefined && limitRaw !== '') {
    const parsedLimit = Number(limitRaw)
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      errors.limit = 'Limit must be an integer between 1 and 100.'
    } else {
      limit = parsedLimit
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    filters: { date, timeSlot, page, limit },
  }
}

module.exports = {
  TIME_SLOTS,
  TIME_SLOT_LABELS,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
  getTodayDateString,
  parseReadingId,
  validateReadingInput,
  validateReadingFilters,
}
