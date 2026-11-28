export function errorMessage(error, fallback = 'Request failed. Please try again.') {
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  const data = error?.response?.data
  if (Array.isArray(data?.errors)) {
    return data.errors.map((item) => `${item.field}: ${item.message}`).join('; ')
  }
  if (typeof data?.detail === 'string') return data.detail
  if (Array.isArray(data?.detail)) return data.detail.map((item) => item.msg || 'Invalid input').join('; ')
  return fallback
}
