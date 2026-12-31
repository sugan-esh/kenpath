import { apiClient } from '../api/auth.js'

export async function getUserProfile() {
  const response = await apiClient.get('/users/profile')
  return response.data
}

export async function updateUserProfile(payload) {
  const response = await apiClient.put('/users/profile', payload)
  return response.data
}

export async function changeUserPassword(payload) {
  const response = await apiClient.put('/users/change-password', payload)
  return response.data
}
