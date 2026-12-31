const express = require('express')
const reportController = require('../controllers/reportController')
const { requireAuth } = require('../middleware/authMiddleware')

const router = express.Router()

// All report & export endpoints require a valid JWT Bearer token
router.use(requireAuth)

router.get('/', reportController.getReport)
router.get('/export/pdf', reportController.exportPdf)
router.get('/export/csv', reportController.exportCsv)

module.exports = router
