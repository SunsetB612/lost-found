import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getApiErrorMessage(
  error: unknown,
  fallback = '请求失败，请稍后重试',
) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data?.message === 'string') {
      return data.message
    }
    if (data && typeof data === 'object') {
      const ignoredKeys = new Set(['timestamp', 'path', 'error', 'status'])
      const firstMessage = Object.entries(data).find(
        ([key, value]) =>
          !ignoredKeys.has(key) && typeof value === 'string',
      )
      if (firstMessage && typeof firstMessage[1] === 'string') {
        return firstMessage[1]
      }
    }
  }
  return fallback
}
