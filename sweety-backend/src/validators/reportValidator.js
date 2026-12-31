const { getTodayDateString } = require('./readingValidator')

const VALID_PERIODS = ['daily', 'mtd', 'monthly', 'custom']
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MONTH_PATTERN = /^\d{4}-\d{2}$/
const MAX_CUSTOM_RANGE_DAYS = 366

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr)) {
    return false
  }
  const [year, month, day] = dateStr.split('-').map(Number)
  if (year < 1900) return false
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

function isValidMonth(monthStr) {
  if (typeof monthStr !== 'string' || !MONTH_PATTERN.test(monthStr)) {
    return false
  }
  const [year, month] = monthStr.split('-').map(Number)
  return year >= 1900 && month >= 1 && month <= 12
}

function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

function diffDaysInclusive(startDate, endDate) {
  const [sy, sm, sd] = startDate.split('-').map(Number)
  const [ey, em, ed] = endDate.split('-').map(Number)
  const startMs = Date.UTC(sy, sm - 1, sd)
  const endMs = Date.UTC(ey, em - 1, ed)
  return Math.floor((endMs - startMs) / 86400000) + 1
}

function formatReadableDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatMonthLabel(year, month) {
  return `${MONTH_NAMES[month - 1]} ${year}`
}

function validateReportQuery(query) {
  const today = getTodayDateString()
  const [todayYear, todayMonth] = today.split('-').map(Number)
  const currentMonthStr = `${todayYear}-${String(todayMonth).padStart(2, '0')}`

  const rawPeriod =
    typeof query?.period === 'string' && query.period.trim() !== ''
      ? query.period.trim().toLowerCase()
      : 'mtd'

  if (!VALID_PERIODS.includes(rawPeriod)) {
    return {
      isValid: false,
      errors: {
        period: `Period must be one of: ${VALID_PERIODS.join(', ')}.`,
      },
    }
  }

  let startDate
  let endDate
  let label
  let fileSlug

  if (rawPeriod === 'daily') {
    const rawDate =
      typeof query?.date === 'string' && query.date.trim() !== ''
        ? query.date.trim()
        : today

    if (!isValidCalendarDate(rawDate)) {
      return {
        isValid: false,
        errors: { date: 'Date must be a valid date in YYYY-MM-DD format.' },
      }
    }
    if (rawDate > today) {
      return {
        isValid: false,
        errors: { date: 'Future dates are not allowed for reports.' },
      }
    }

    startDate = rawDate
    endDate = rawDate
    label = `Daily · ${formatReadableDate(rawDate)}`
    fileSlug = rawDate
  } else if (rawPeriod === 'mtd') {
    startDate = `${currentMonthStr}-01`
    endDate = today
    label = `Current Month · ${formatMonthLabel(todayYear, todayMonth)}`
    fileSlug = `${currentMonthStr}-mtd`
  } else if (rawPeriod === 'monthly') {
    const rawMonth =
      typeof query?.month === 'string' && query.month.trim() !== ''
        ? query.month.trim()
        : currentMonthStr

    if (!isValidMonth(rawMonth)) {
      return {
        isValid: false,
        errors: { month: 'Month must be in YYYY-MM format.' },
      }
    }
    if (rawMonth > currentMonthStr) {
      return {
        isValid: false,
        errors: { month: 'Future months are not allowed for reports.' },
      }
    }

    const [year, month] = rawMonth.split('-').map(Number)
    const lastDay = String(getDaysInMonth(year, month)).padStart(2, '0')
    startDate = `${rawMonth}-01`
    endDate = rawMonth === currentMonthStr ? today : `${rawMonth}-${lastDay}`
    label =
      rawMonth === currentMonthStr
        ? `Current Month · ${formatMonthLabel(year, month)}`
        : formatMonthLabel(year, month)
    fileSlug = rawMonth
  } else {
    const rawStart = typeof query?.startDate === 'string' ? query.startDate.trim() : ''
    const rawEnd = typeof query?.endDate === 'string' ? query.endDate.trim() : ''
    const errors = {}

    if (!rawStart) {
      errors.startDate = 'Start date is required for a custom range.'
    } else if (!isValidCalendarDate(rawStart)) {
      errors.startDate = 'Start date must be a valid YYYY-MM-DD date.'
    } else if (rawStart > today) {
      errors.startDate = 'Start date cannot be in the future.'
    }

    if (!rawEnd) {
      errors.endDate = 'End date is required for a custom range.'
    } else if (!isValidCalendarDate(rawEnd)) {
      errors.endDate = 'End date must be a valid YYYY-MM-DD date.'
    } else if (rawEnd > today) {
      errors.endDate = 'End date cannot be in the future.'
    }

    if (Object.keys(errors).length > 0) {
      return { isValid: false, errors }
    }

    if (rawStart > rawEnd) {
      return {
        isValid: false,
        errors: {
          startDate: 'Start date must be on or before end date.',
        },
      }
    }

    const span = diffDaysInclusive(rawStart, rawEnd)
    if (span > MAX_CUSTOM_RANGE_DAYS) {
      return {
        isValid: false,
        errors: {
          endDate: `Custom range cannot exceed ${MAX_CUSTOM_RANGE_DAYS} days.`,
        },
      }
    }

    startDate = rawStart
    endDate = rawEnd
    label =
      rawStart === rawEnd
        ? formatReadableDate(rawStart)
        : `${formatReadableDate(rawStart)} – ${formatReadableDate(rawEnd)}`
    fileSlug = rawStart === rawEnd ? rawStart : `${rawStart}-to-${rawEnd}`
  }

  const daysCount = diffDaysInclusive(startDate, endDate)

  return {
    isValid: true,
    errors: {},
    period: {
      type: rawPeriod,
      label,
      startDate,
      endDate,
      daysCount,
      expectedReadings: daysCount * 4,
      fileSlug,
    },
  }
}

module.exports = {
  VALID_PERIODS,
  formatReadableDate,
  validateReportQuery,
}
