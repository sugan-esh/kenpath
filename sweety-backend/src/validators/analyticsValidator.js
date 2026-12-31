const VALID_WINDOWS = [7, 14, 30, 90]

function validateWindowDays(query, defaultDays = 14) {
  const raw = query?.days
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { isValid: true, days: defaultDays, errors: {} }
  }

  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || !VALID_WINDOWS.includes(parsed)) {
    return {
      isValid: false,
      days: defaultDays,
      errors: {
        days: `Window must be one of: ${VALID_WINDOWS.join(', ')} days.`,
      },
    }
  }

  return { isValid: true, days: parsed, errors: {} }
}

module.exports = {
  VALID_WINDOWS,
  validateWindowDays,
}
