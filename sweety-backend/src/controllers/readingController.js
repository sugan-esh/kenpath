const readingService = require('../services/readingService')
const {
  TIME_SLOT_LABELS,
  parseReadingId,
  validateReadingFilters,
  validateReadingInput,
} = require('../validators/readingValidator')

const MAX_READINGS_PER_DAY = 4

function handleDatabaseError(error, res) {
  if (error.code === '23505') {
    return res.status(409).json({
      message: 'A reading already exists for this time slot on the selected date.',
    })
  }
  if (error.code === '23514') {
    return res.status(400).json({
      message: 'Invalid reading value or time slot. Please check your input.',
    })
  }
  if (error.code === '22P02') {
    return res.status(400).json({
      message: 'Invalid input format provided.',
    })
  }
  throw error
}

async function createReading(req, res) {
  const userId = req.user.id
  const validation = validateReadingInput(req.body)

  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const { readingDate, timeSlot, value } = validation.data

  const duplicate = await readingService.findDuplicateSlot({
    userId,
    readingDate,
    timeSlot,
  })
  if (duplicate) {
    const slotLabel = TIME_SLOT_LABELS[timeSlot] || timeSlot
    return res.status(409).json({
      message: `A reading for ${slotLabel} already exists on ${readingDate}.`,
      errors: {
        timeSlot: `Already recorded for ${readingDate}.`,
      },
    })
  }

  const dayCount = await readingService.countReadingsForDate({
    userId,
    readingDate,
  })
  if (dayCount >= MAX_READINGS_PER_DAY) {
    return res.status(409).json({
      message: `Maximum of ${MAX_READINGS_PER_DAY} readings per day reached for ${readingDate}.`,
    })
  }

  try {
    const reading = await readingService.createReading({
      userId,
      readingDate,
      timeSlot,
      value,
    })

    return res.status(201).json({
      message: 'Reading added successfully.',
      reading,
    })
  } catch (error) {
    return handleDatabaseError(error, res)
  }
}

async function getReadings(req, res) {
  const userId = req.user.id
  const validation = validateReadingFilters(req.query)

  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const result = await readingService.listReadings({
    userId,
    ...validation.filters,
  })

  return res.status(200).json(result)
}

async function getReadingById(req, res) {
  const id = parseReadingId(req.params.id)
  if (!id) {
    return res.status(400).json({
      message: 'Invalid reading ID.',
    })
  }

  const reading = await readingService.getReadingById({
    id,
    userId: req.user.id,
  })

  if (!reading) {
    return res.status(404).json({
      message: 'Reading not found.',
    })
  }

  return res.status(200).json({ reading })
}

async function updateReading(req, res) {
  const id = parseReadingId(req.params.id)
  if (!id) {
    return res.status(400).json({
      message: 'Invalid reading ID.',
    })
  }

  const userId = req.user.id
  const existing = await readingService.getReadingById({ id, userId })
  if (!existing) {
    return res.status(404).json({
      message: 'Reading not found.',
    })
  }

  const validation = validateReadingInput(req.body)
  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const { readingDate, timeSlot, value } = validation.data

  // Exclude the current reading from duplicate checks when editing
  const duplicate = await readingService.findDuplicateSlot({
    userId,
    readingDate,
    timeSlot,
    excludeId: id,
  })
  if (duplicate) {
    const slotLabel = TIME_SLOT_LABELS[timeSlot] || timeSlot
    return res.status(409).json({
      message: `Another reading for ${slotLabel} already exists on ${readingDate}.`,
      errors: {
        timeSlot: `Already recorded for ${readingDate}.`,
      },
    })
  }

  const dayCount = await readingService.countReadingsForDate({
    userId,
    readingDate,
    excludeId: id,
  })
  if (dayCount >= MAX_READINGS_PER_DAY) {
    return res.status(409).json({
      message: `Maximum of ${MAX_READINGS_PER_DAY} readings per day reached for ${readingDate}.`,
    })
  }

  try {
    const reading = await readingService.updateReading({
      id,
      userId,
      readingDate,
      timeSlot,
      value,
    })

    return res.status(200).json({
      message: 'Reading updated successfully.',
      reading,
    })
  } catch (error) {
    return handleDatabaseError(error, res)
  }
}

async function deleteReading(req, res) {
  const id = parseReadingId(req.params.id)
  if (!id) {
    return res.status(400).json({
      message: 'Invalid reading ID.',
    })
  }

  const deleted = await readingService.deleteReading({
    id,
    userId: req.user.id,
  })

  if (!deleted) {
    return res.status(404).json({
      message: 'Reading not found.',
    })
  }

  return res.status(200).json({
    message: 'Reading deleted successfully.',
    id: deleted.id,
  })
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
}
