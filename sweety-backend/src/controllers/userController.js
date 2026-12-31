const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const userService = require('../services/userService')
const {
  validateProfileUpdate,
  validateChangePassword,
} = require('../validators/userValidator')

const SALT_ROUNDS = 12

function signToken(user) {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    const error = new Error('JWT_SECRET is not configured in environment variables.')
    error.statusCode = 500
    throw error
  }

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
  )
}

async function getProfile(req, res) {
  const user = await userService.getUserProfileById(req.user.id)

  if (!user) {
    return res.status(404).json({
      message: 'User profile not found.',
    })
  }

  return res.status(200).json({ user })
}

async function updateProfile(req, res) {
  const userId = req.user.id
  const validation = validateProfileUpdate(req.body)

  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const currentUser = await userService.getUserProfileById(userId)
  if (!currentUser) {
    return res.status(404).json({
      message: 'User profile not found.',
    })
  }

  const { updates } = validation

  if (updates.email && updates.email !== currentUser.email.toLowerCase()) {
    const conflict = await userService.findEmailConflict(updates.email, userId)
    if (conflict) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: {
          email: 'This email address is already registered to another account.',
        },
      })
    }
  }

  try {
    const updatedUser = await userService.updateUserProfile(userId, updates)
    if (!updatedUser) {
      return res.status(404).json({
        message: 'User profile not found.',
      })
    }

    const emailChanged =
      updates.email && updates.email !== currentUser.email.toLowerCase()

    const responseBody = {
      message: 'Profile updated successfully.',
      user: updatedUser,
    }

    if (emailChanged) {
      responseBody.token = signToken(updatedUser)
    }

    return res.status(200).json(responseBody)
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: {
          email: 'This email address is already registered to another account.',
        },
      })
    }
    if (error.code === '23514' || error.code === '22P02' || error.code === '22007') {
      return res.status(400).json({
        message: 'One or more profile fields contain an invalid value.',
      })
    }
    throw error
  }
}

async function changePassword(req, res) {
  const userId = req.user.id
  const validation = validateChangePassword(req.body)

  if (!validation.isValid) {
    return res.status(400).json({
      message: Object.values(validation.errors)[0],
      errors: validation.errors,
    })
  }

  const account = await userService.getUserPasswordHashById(userId)
  if (!account) {
    return res.status(404).json({
      message: 'User account not found.',
    })
  }

  const isMatch = await bcrypt.compare(
    validation.data.currentPassword,
    account.password,
  )
  if (!isMatch) {
    return res.status(400).json({
      message: 'Current password is incorrect.',
      errors: {
        currentPassword: 'Current password is incorrect.',
      },
    })
  }

  const nextPasswordHash = await bcrypt.hash(
    validation.data.newPassword,
    SALT_ROUNDS,
  )
  await userService.updateUserPassword(userId, nextPasswordHash)

  return res.status(200).json({
    message: 'Password updated successfully.',
  })
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
}
