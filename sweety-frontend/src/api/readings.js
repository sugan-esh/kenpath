import { apiClient } from './auth.js'

export async function fetchReadings(params = {}) {
  const response = await apiClient.get('/readings', { params })
  return response.data
}

export async function fetchReadingById(id) {
  const response = await apiClient.get(`/readings/${id}`)
  return response.data
}

export async function createReading(payload) {
  const response = await apiClient.post('/readings', {
    readingDate: payload.readingDate,
    timeSlot: payload.timeSlot,
    value: Number(payload.value),
  })
  return response.data
}

export async function updateReading(id, payload) {
  const response = await apiClient.put(`/readings/${id}`, {
    readingDate: payload.readingDate,
    timeSlot: payload.timeSlot,
    value: Number(payload.value),
  })
  return response.data
}

export async function deleteReading(id) {
  const response = await apiClient.delete(`/readings/${id}`)
  return response.data
}
