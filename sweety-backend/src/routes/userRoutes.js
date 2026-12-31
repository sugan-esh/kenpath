const express = require('express')
const userController = require('../controllers/userController')
const { requireAuth } = require('../middleware/authMiddleware')

const router = express.Router()

// All user profile endpoints require a valid JWT Bearer token
router.use(requireAuth)

router.get('/profile', userController.getProfile)
router.put('/profile', userController.updateProfile)
router.put('/change-password', userController.changePassword)

module.exports = router
