import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sweety_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function registerUser({ fullName, email, password }) {
  const response = await apiClient.post('/auth/register', {
    fullName,
    email,
    password,
  })
  return response.data
}

export async function loginUser({ email, password }) {
  const response = await apiClient.post('/auth/login', {
    email,
    password,
  })
  return response.data
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me')
  return response.data
}
