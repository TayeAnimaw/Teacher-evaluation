// Minimal client for the Laravel API (evaluations-backend).
// Base URL: VITE_API_URL in .env (default http://localhost:8001/api).

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8001/api').replace(/\/$/, '')
const TOKEN_KEY = 'teacherevaluation.token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

// The server says "trainer"; the interface says "instructor".
const uiWords = (m) => m
  .replace(/\b([Aa]) trainer\b/g, (_, a) => (a === 'A' ? 'An' : 'an') + ' instructor')
  .replace(/\b([Tt])rainer(s?)\b/g, (_, t, s) => (t === 'T' ? 'I' : 'i') + 'nstructor' + s)

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function request(method, path, body) {
  let res
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0)
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Laravel validation errors: show the first field message.
    const first = data.errors && Object.values(data.errors)[0]?.[0]
    throw new ApiError(uiWords(first || data.message || `Request failed (${res.status}).`), res.status)
  }
  return data
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b = {}) => request('POST', p, b),
  put: (p, b = {}) => request('PUT', p, b),
  patch: (p, b = {}) => request('PATCH', p, b),
  del: (p) => request('DELETE', p),
}
