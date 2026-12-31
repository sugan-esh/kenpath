import { apiClient } from '../api/auth.js'

export async function fetchDashboard(days = 14) {
  const response = await apiClient.get('/dashboard', { params: { days } })
  return response.data
}

export async function fetchInsights(days = 14) {
  const response = await apiClient.get('/insights', { params: { days } })
  return response.data
}

export async function sendInsightChat({ message, days = 14, history = [] }) {
  const response = await apiClient.post(
    '/insights/chat',
    { message, days, history },
    { timeout: 30000 },
  )
  return response.data
}
