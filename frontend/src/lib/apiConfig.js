const BACKEND_BASE_URL = (import.meta.env.VITE_BACKEND_BASE_URL || '').trim().replace(/\/+$/, '')

export function apiEndpoint(configuredUrl, path) {
  if (BACKEND_BASE_URL) return `${BACKEND_BASE_URL}/${path}`
  return configuredUrl || `http://127.0.0.1:8000/${path}`
}
