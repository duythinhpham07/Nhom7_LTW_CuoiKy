const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const API_BASE = `${API_ORIGIN}/api`
const TOKEN_KEY = 'rentora.token'

export class ApiError extends Error {
  status: number
  errors?: Record<string, unknown>

  constructor(status: number, message: string, errors?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

type Query = Record<string, string | number | boolean | undefined | null>

export const toQuery = (query: Query = {}) => {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const text = params.toString()
  return text ? `?${text}` : ''
}

let onUnauthorized: (() => void) | null = null
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler
}

interface RequestOptions {
  method?: string
  body?: unknown
  query?: Query
  signal?: AbortSignal
}

export const request = async <T>(path: string, { method = 'GET', body, query, signal }: RequestOptions = {}) => {
  const token = tokenStore.get()
  const isForm = body instanceof FormData
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}${toQuery(query)}`, {
      method,
      signal,
      headers: {
        ...(!isForm && body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error
    throw new ApiError(0, 'Không kết nối được máy chủ, kiểm tra mạng hoặc thử lại sau')
  }

  const data = response.headers.get('content-type')?.includes('json') ? await response.json() : null
  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized?.()
    throw new ApiError(response.status, data?.message ?? 'Có lỗi xảy ra', data?.errors)
  }
  return data as T
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export const assetUrl = (path?: string) => {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${API_ORIGIN}${path}`
}

export const downloadPdf = async (invoiceId: string, fileName: string) => {
  const token = tokenStore.get()
  const response = await fetch(`${API_BASE}/invoices/${invoiceId}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new ApiError(response.status, data?.message ?? 'Không tải được PDF')
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${fileName}.pdf`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const uploadImages = async (files: File[]) => {
  const form = new FormData()
  files.forEach((file) => form.append('images', file))
  const { urls } = await request<{ urls: string[] }>('/uploads', { method: 'POST', body: form })
  return urls
}
