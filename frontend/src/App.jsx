// frontend/src/App.jsx
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProjectProvider } from './context/ProjectContext'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import { Spinner } from './components/ui'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ProjectsPage from './pages/ProjectsPage'
import DashboardPage from './pages/DashboardPage'
import ExpensesPage from './pages/ExpensesPage'
import DocumentsPage from './pages/DocumentsPage'
import VendorsPage from './pages/VendorsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import AdminPage from './pages/AdminPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import { pageView } from './utils/analytics'

function Analytics() {
  const location = useLocation()
  useEffect(() => { pageView(location.pathname + location.search) }, [location])
  return null
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <Spinner size={32} />
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return children
}

// ✅ NEW — blocks non-admins from /admin route
function RequireAdmin({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <Spinner size={32} />
    </div>
  )
  if (!user)          return <Navigate to="/login" replace />
  if (!user.isAdmin)  return <Navigate to="/projects" replace />
  return children
}

function ProjectLayout() {
  const { projectId } = useParams()
  return (
    <div style={{ display:'flex', minHeight:'100vh', background: 'var(--bg)' }}>
      <Sidebar projectId={projectId} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Header projectId={projectId} />
        <main style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Analytics />
      <AuthProvider>
        <ProjectProvider>
          <Toaster
            position="top-right"
            toastOptions={{ style:{ fontFamily:'var(--font)', fontSize:'14px', borderRadius:'8px' }, duration:3500 }}
          />
          <Routes>
            <Route path="/"                      element={<LandingPage />} />
            <Route path="/login"                 element={<LoginPage />} />
            <Route path="/register"              element={<RegisterPage />} />
            <Route path="/forgot-password"       element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* ✅ Admin route — only accessible if isAdmin: true */}
            <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />

            <Route path="/projects" element={<RequireAuth><ProjectsPage /></RequireAuth>} />
            <Route path="/projects/:projectId" element={<RequireAuth><ProjectLayout /></RequireAuth>}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"  element={<DashboardPage />} />
              <Route path="expenses"   element={<ExpensesPage />} />
              <Route path="documents"  element={<DocumentsPage />} />
              <Route path="vendors"    element={<VendorsPage />} />
              <Route path="analytics"  element={<AnalyticsPage />} />
              <Route path="settings"   element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ProjectProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}