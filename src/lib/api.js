const BASE = '/api'

/* Mật khẩu sửa/xoá: giữ trong sessionStorage nên chỉ cần nhập một lần mỗi phiên,
   đóng tab là quên. Không bao giờ ghi xuống localStorage. */
const PW_KEY = 'trip.editPassword'
let editPassword = sessionStorage.getItem(PW_KEY) || ''

export function setEditPassword(value) {
  editPassword = value || ''
  if (editPassword) sessionStorage.setItem(PW_KEY, editPassword)
  else sessionStorage.removeItem(PW_KEY)
}

export const hasEditPassword = () => Boolean(editPassword)

async function request(path, { method = 'GET', body, password } = {}) {
  const pw = password !== undefined ? password : editPassword
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : null),
        ...(pw ? { 'x-edit-password': pw } : null),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Không kết nối được máy chủ')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(data?.error || `Lỗi ${res.status}`)
    err.status = res.status
    throw err
  }
  return data
}

const enc = encodeURIComponent

export const api = {
  health: () => request('/health'),
  checkPassword: (password) => request('/auth', { method: 'POST', password }),

  listTrips: () => request('/trips'),
  createTrip: (name) => request('/trips', { method: 'POST', body: { name } }),
  importTrip: (trip) => request('/trips/import', { method: 'POST', body: { trip } }),
  getTrip: (id) => request(`/trips/${enc(id)}`),
  updateTrip: (id, patch) => request(`/trips/${enc(id)}`, { method: 'PATCH', body: patch }),
  deleteTrip: (id) => request(`/trips/${enc(id)}`, { method: 'DELETE' }),

  addPerson: (id, name) => request(`/trips/${enc(id)}/people`, { method: 'POST', body: { name } }),
  renamePerson: (id, personId, name) =>
    request(`/trips/${enc(id)}/people/${enc(personId)}`, { method: 'PATCH', body: { name } }),
  removePerson: (id, personId) =>
    request(`/trips/${enc(id)}/people/${enc(personId)}`, { method: 'DELETE' }),

  addExpense: (id, expense) => request(`/trips/${enc(id)}/expenses`, { method: 'POST', body: expense }),
  updateExpense: (id, expenseId, patch) =>
    request(`/trips/${enc(id)}/expenses/${enc(expenseId)}`, { method: 'PATCH', body: patch }),
  removeExpense: (id, expenseId) =>
    request(`/trips/${enc(id)}/expenses/${enc(expenseId)}`, { method: 'DELETE' }),
}
