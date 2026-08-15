// frontend/src/utils/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,  // 30 second timeout for all requests
})

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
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
  changePassword: (data)           => api.patch('/api/v1/auth/change-password', data),
  forgotPassword: (email)          => api.post('/api/v1/auth/forgot-password', { email }, { timeout: 60000 }),
  resetPassword:  (token, password)=> api.post(`/api/v1/auth/reset-password/${token}`, { password }),
  refreshToken:   ()               => api.post('/api/v1/auth/refresh-token'),
}

export const projectsApi = {
  list:             ()               => api.get('/api/v1/projects'),
  get:              (id)             => api.get(`/api/v1/projects/${id}`),
  create:           (data)           => api.post('/api/v1/projects', data),
  update:           (id, data)       => api.patch(`/api/v1/projects/${id}`, data),
  join:             (inviteCode)     => api.post('/api/v1/projects/join', { inviteCode }),
  regenerateInvite: (id)             => api.post(`/api/v1/projects/${id}/regenerate-invite`),
  removeMember:     (pid, uid)       => api.delete(`/api/v1/projects/${pid}/members/${uid}`),
  archive:          (id)             => api.patch(`/api/v1/projects/${id}/archive`),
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
  list: (projectId) => api.get('/api/v1/vendors', { params: { projectId } }),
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
