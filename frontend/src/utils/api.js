import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Versioned convenience methods — all routes go through /api/v1/
export const authApi = {
  register:       (data)          => api.post('/api/v1/auth/register', data),
  login:          (data)          => api.post('/api/v1/auth/login', data),
  me:             ()              => api.get('/api/v1/auth/me'),
  updateMe:       (data)          => api.patch('/api/v1/auth/me', data),
  changePassword: (data)          => api.patch('/api/v1/auth/change-password', data),
  forgotPassword: (email)         => api.post('/api/v1/auth/forgot-password', { email }),           // ✅ NEW
  resetPassword:  (token, password) => api.post(`/api/v1/auth/reset-password/${token}`, { password }), // ✅ NEW
}

export const projectsApi = {
  list: () => api.get('/api/v1/projects'),
  get: (id) => api.get(`/api/v1/projects/${id}`),
  create: (data) => api.post('/api/v1/projects', data),
  update: (id, data) => api.patch(`/api/v1/projects/${id}`, data),
  join: (inviteCode) => api.post('/api/v1/projects/join', { inviteCode }),
  regenerateInvite: (id) => api.post(`/api/v1/projects/${id}/regenerate-invite`),
  removeMember: (projectId, userId) => api.delete(`/api/v1/projects/${projectId}/members/${userId}`),
  archive: (id) => api.patch(`/api/v1/projects/${id}/archive`),
}

export const expensesApi = {
  list: (params) => api.get('/api/v1/expenses', { params }),
  create: (formData) => api.post('/api/v1/expenses', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, formData) => api.patch(`/api/v1/expenses/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/api/v1/expenses/${id}`),
  analytics: (projectId) => api.get(`/api/v1/expenses/analytics/${projectId}`),
  export: (projectId) => api.get(`/api/v1/expenses/export/${projectId}`, { responseType: 'blob' }),
}

export const documentsApi = {
  list: (params) => api.get('/api/v1/documents', { params }),
  upload: (formData) => api.post('/api/v1/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/api/v1/documents/${id}`),
}

export const vendorsApi = {
  list: (projectId) => api.get('/api/v1/vendors', { params: { projectId } }),
}

export default api
