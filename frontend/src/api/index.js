/**
 * SIMHASTHA SMART – API Helper
 *
 * Simple explanation:
 * This file contains functions to call our FastAPI backend.
 * Instead of writing fetch() calls in every component, we centralize them here.
 * BASE_URL points to our FastAPI server.
 */

const BASE_URL = 'http://localhost:8000'

// Generic GET request
export async function apiGet(path) {
  const response = await fetch(`${BASE_URL}${path}`)
  if (!response.ok) throw new Error(`API Error: ${response.status}`)
  return response.json()
}

// Generic POST request
export async function apiPost(path, data) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.detail || `API Error: ${response.status}`)
  }
  return response.json()
}

// POST with form data (for file uploads)
export async function apiPostForm(path, formData) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    body: formData,  // Don't set Content-Type header – browser sets it with boundary
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.detail || `API Error: ${response.status}`)
  }
  return response.json()
}

// Health check
export async function checkHealth() {
  try {
    const data = await apiGet('/')
    return data.status === 'online'
  } catch {
    return false
  }
}

// ─── Visitor APIs ─────────────────────────────────────────────────────────────
export const visitorApi = {
  register: (data) => apiPost('/visitors/register', data),
  getAll:   ()     => apiGet('/visitors/'),
  getOne:   (id)   => apiGet(`/visitors/${id}`),
}

// ─── Scanner APIs ─────────────────────────────────────────────────────────────
export const scannerApi = {
  scan:    (data) => apiPost('/scanner/scan', data),
  getLogs: ()     => apiGet('/scanner/logs'),
}

// ─── Dashboard APIs ───────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () => apiGet('/dashboard/stats'),
}

// ─── Emergency APIs ───────────────────────────────────────────────────────────
export const emergencyApi = {
  report:  (data) => apiPost('/emergency/report', data),
  getList: ()     => apiGet('/emergency/list'),
}

// ─── Ambulance APIs ───────────────────────────────────────────────────────────
export const ambulanceApi = {
  updateLocation: (data) => apiPost('/ambulance/update-location', data),
  getAll:         ()     => apiGet('/ambulance/'),
}

// ─── Lost & Found APIs ────────────────────────────────────────────────────────
export const lostFoundApi = {
  report: (formData) => apiPostForm('/lost-found/report', formData),
  search: (query)    => apiGet(`/lost-found/search?q=${encodeURIComponent(query)}`),
  markFound: (id)    => apiPost(`/lost-found/found/${id}`, {}),
}
