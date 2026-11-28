// DAY 3 — Shared axios instance
// Attaches the JWT token (stored in localStorage after login) to every
// request automatically, and points at the FastAPI backend.

import axios from 'axios'
import { expireSession } from './session.js'

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || (import.meta.env?.PROD ? '/' : 'http://localhost:8000'),
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use((response) => response, (error) => {
  const sentToken = error.config?.headers?.Authorization
  const currentToken = localStorage.getItem('token')
  if (error.response?.status === 401 && sentToken === `Bearer ${currentToken}` &&
      !['/api/auth/login', '/api/auth/register'].includes(error.config?.url)) {
    expireSession()
  }
  return Promise.reject(error)
})

export default api
