const express = require('express')
const readingController = require('../controllers/readingController')
const { requireAuth } = require('../middleware/authMiddleware')

const router = express.Router()

// All reading endpoints require a valid JWT Bearer token
router.use(requireAuth)

router.post('/', readingController.createReading)
router.get('/', readingController.getReadings)
router.get('/:id', readingController.getReadingById)
router.put('/:id', readingController.updateReading)
router.delete('/:id', readingController.deleteReading)

module.exports = router
