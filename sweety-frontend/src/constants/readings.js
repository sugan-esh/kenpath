import { Coffee, Moon, Sunrise, Utensils } from 'lucide-react'

export const MIN_GLUCOSE_VALUE = 40
export const MAX_GLUCOSE_VALUE = 600
export const MAX_READINGS_PER_DAY = 4

export const TIME_SLOTS = [
  {
    value: 'MORNING',
    label: 'Morning (fasting)',
    shortLabel: 'Morning',
    hint: 'Before your first meal',
    icon: Sunrise,
  },
  {
    value: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    shortLabel: 'After breakfast',
    hint: 'Post-meal morning check',
    icon: Coffee,
  },
  {
    value: 'AFTER_LUNCH',
    label: 'After lunch',
    shortLabel: 'After lunch',
    hint: 'Post-meal afternoon check',
    icon: Utensils,
  },
  {
    value: 'AFTER_DINNER',
    label: 'After dinner',
    shortLabel: 'After dinner',
    hint: 'Evening post-meal check',
    icon: Moon,
  },
]

export const TIME_SLOT_MAP = Object.fromEntries(
  TIME_SLOTS.map((slot) => [slot.value, slot]),
)

export function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function shiftDateString(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + deltaDays)
  const nextYear = date.getFullYear()
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0')
  const nextDay = String(date.getDate()).padStart(2, '0')
  return `${nextYear}-${nextMonth}-${nextDay}`
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return ''
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function validateReadingForm(values) {
  const errors = {}
  const today = getTodayDateString()

  if (!values.readingDate) {
    errors.readingDate = 'Reading date is required.'
  } else if (values.readingDate > today) {
    errors.readingDate = 'Future dates are not allowed.'
  }

  if (!values.timeSlot) {
    errors.timeSlot = 'Please select a time slot.'
  } else if (!TIME_SLOT_MAP[values.timeSlot]) {
    errors.timeSlot = 'Please choose one of the four predefined slots.'
  }

  const rawValue = String(values.value ?? '').trim()
  if (!rawValue) {
    errors.value = 'Glucose value is required.'
  } else if (!/^-?\d+$/.test(rawValue)) {
    errors.value = 'Glucose value must be a whole number (integer).'
  } else {
    const numeric = Number(rawValue)
    if (numeric < MIN_GLUCOSE_VALUE || numeric > MAX_GLUCOSE_VALUE) {
      errors.value = `Enter an integer between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dL.`
    }
  }

  return errors
}
