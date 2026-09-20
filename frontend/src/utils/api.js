// frontend/src/utils/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,  // 30 second timeout for all requests
})

// Global mouse movement listener for bot detection telemetry
if (typeof window !== 'undefined') {
  window.__mouseTelemetry = []
  window.addEventListener('mousemove', (e) => {
    if (window.__mouseTelemetry.length < 85) {
      window.__mouseTelemetry.push([e.clientX, e.clientY, Date.now()])
    }
  })
}

// Attach JWT to every request & inject bot detection telemetry for auth endpoints
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  
  if (config.url && (config.url.includes('/auth/login') || config.url.includes('/auth/register'))) {
    if (config.data && typeof config.data === 'object') {
      config.data.mouse_points = window.__mouseTelemetry || []
      window.__mouseTelemetry = [] // Reset
    }
  }
  return config
})

// ✅ FIXED: only redirect to login on 401 from protected routes,
// never on auth endpoints (/auth/*) or when already on login/register pages
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const is401       = err.response?.status === 401
    const isAuthRoute = err.config?.url?.includes('/auth/')
    const isOnAuthPage = window.location.pathname === '/login' ||
                         window.location.pathname === '/register' ||
                         window.location.pathname.startsWith('/reset-password')

    if (is401 && !isAuthRoute && !isOnAuthPage) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  register:       (data)           => api.post('/api/v1/auth/register', data),
  login:          (data)           => api.post('/api/v1/auth/login', data),
  me:             ()               => api.get('/api/v1/auth/me'),
  updateMe:       (data)           => api.patch('/api/v1/auth/me', data),
  deleteAccount:  ()               => api.delete('/api/v1/auth/me'),
  changePassword: (data)           => api.patch('/api/v1/auth/change-password', data),
  forgotPassword: (email)          => api.post('/api/v1/auth/forgot-password', { email }, { timeout: 60000 }),
  resetPassword:  (token, password)=> api.post(`/api/v1/auth/reset-password/${token}`, { password }),
  refreshToken:   ()               => api.post('/api/v1/auth/refresh-token'),
  googleStatus:   ()               => api.get('/api/v1/auth/google/status'),
  google:         (credential)     => api.post('/api/v1/auth/google', { credential }),
}

export const projectsApi = {
  list:                (params)              => api.get('/api/v1/projects', { params }),
  summary:             ()                    => api.get('/api/v1/projects/summary'),
  get:                 (id)                  => api.get(`/api/v1/projects/${id}`),
  create:              (data)                => api.post('/api/v1/projects', data),
  update:              (id, data)            => api.patch(`/api/v1/projects/${id}`, data),
  join:                (inviteCode)          => api.post('/api/v1/projects/join', { inviteCode }),
  regenerateInvite:    (id)                  => api.post(`/api/v1/projects/${id}/regenerate-invite`),
  removeMember:        (pid, uid)            => api.delete(`/api/v1/projects/${pid}/members/${uid}`),
  archive:             (id)                  => api.patch(`/api/v1/projects/${id}/archive`),
  unarchive:           (id)                  => api.patch(`/api/v1/projects/${id}/unarchive`),
  requestAccess:       (id, message)         => api.post(`/api/v1/projects/${id}/request-access`, { message }),
  reviewAccessRequest: (pid, reqId, status)  => api.patch(`/api/v1/projects/${pid}/access-requests/${reqId}`, { status }),
  updateMemberRole:    (pid, uid, role)      => api.patch(`/api/v1/projects/${pid}/members/${uid}/role`, { role }),
  reviewJoinRequest:   (pid, reqId, status)  => api.patch(`/api/v1/projects/${pid}/join-requests/${reqId}`, { status }),
  auditLog:            (pid, params)         => api.get(`/api/v1/projects/${pid}/audit-log`, { params }),
}


export const expensesApi = {
  list:     (params)    => api.get('/api/v1/expenses', { params }),
  create:   (fd)        => api.post(`/api/v1/expenses?projectId=${fd.get('projectId')}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:   (id, fd)    => api.patch(`/api/v1/expenses/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:   (id)        => api.delete(`/api/v1/expenses/${id}`),
  review:   (id, data)  => api.patch(`/api/v1/expenses/${id}/approval`, data),
  analytics:(projectId) => api.get(`/api/v1/expenses/analytics/${projectId}`),
  export:   (projectId) => api.get(`/api/v1/expenses/export/${projectId}`, { responseType: 'blob' }),
  parseReceipt: (fd)    => api.post('/api/v1/expenses/parse-receipt', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
}

export const documentsApi = {
  list:   (params) => api.get('/api/v1/documents', { params }),
  upload: (fd)     => api.post(`/api/v1/documents?projectId=${fd.get('projectId')}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id)     => api.delete(`/api/v1/documents/${id}`),
}

export const vendorsApi = {
  list:        (projectId)   => api.get('/api/v1/vendors', { params: { projectId } }),
  saveProfile: (projectId, data) => api.post(`/api/v1/vendors?projectId=${projectId}`, { ...data, projectId }),
}

export const notificationsApi = {
  list:       (params) => api.get('/api/v1/notifications', { params }),
  markRead:   (id)      => api.patch(`/api/v1/notifications/${id}/read`),
  markAllRead:()        => api.patch('/api/v1/notifications/read-all'),
}

export const recurringApi = {
  list:   (projectId)      => api.get('/api/v1/recurring-expenses', { params: { projectId } }),
  create: (projectId, data)=> api.post(`/api/v1/recurring-expenses?projectId=${projectId}`, { ...data, projectId }),
  toggle: (id, active)     => api.patch(`/api/v1/recurring-expenses/${id}`, { active }),
  delete: (id)             => api.delete(`/api/v1/recurring-expenses/${id}`),
}


export const adminApi = {
  stats:            ()              => api.get('/api/v1/admin/stats'),
  users:            (params)        => api.get('/api/v1/admin/users', { params }),
  projects:         (params)        => api.get('/api/v1/admin/projects', { params }),
  projectExpenses:  (id, params)    => api.get(`/api/v1/admin/projects/${id}/expenses`, { params }),
  projectDocuments: (id, params)    => api.get(`/api/v1/admin/projects/${id}/documents`, { params }),
  audit:            (params)        => api.get('/api/v1/admin/audit', { params }),
  makeAdmin:        (userId)        => api.patch(`/api/v1/admin/users/${userId}/make-admin`),
  deleteUser:       (userId)        => api.delete(`/api/v1/admin/users/${userId}`),
}

export default api
