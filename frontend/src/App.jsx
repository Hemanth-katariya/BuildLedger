// frontend/src/App.jsx
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import toast from 'react-hot-toast'
import { AnimatePresence, motion } from 'framer-motion'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ProjectProvider } from '@/context/ProjectContext'
import { flushQueue, pendingCount } from '@/utils/offlineQueue'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import { Spinner } from '@/components/ui'
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import ProjectsPage from '@/pages/ProjectsPage'
import DashboardPage from '@/pages/DashboardPage'
import ExpensesPage from '@/pages/ExpensesPage'
import DocumentsPage from '@/pages/DocumentsPage'
import VendorsPage from '@/pages/VendorsPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import SettingsPage from '@/pages/SettingsPage'
import AdminPage from '@/pages/AdminPage'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/ResetPasswordPage'
import { pageView } from '@/utils/analytics'

function Analytics() {
  const location = useLocation()
  useEffect(() => { pageView(location.pathname + location.search) }, [location])
  return null
}

// Flushes any expenses queued while offline (see utils/offlineQueue.js) as soon
// as the browser regains connectivity, and once on initial load in case the
// tab was reopened after being offline.
function OfflineSync() {
  useEffect(() => {
    const trySync = () => {
      if (!localStorage.getItem('token')) return // avoid syncing as a logged-out/expired session
      if (pendingCount() === 0) return
      flushQueue().then(({ synced }) => {
        if (synced > 0) {
          toast.success(`Synced ${synced} expense${synced !== 1 ? 's' : ''} saved while offline`)
        }
      })
    }
    trySync()
    window.addEventListener('online', trySync)
    return () => window.removeEventListener('online', trySync)
  }, [])
  return null
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="flex flex-col items-center gap-3">
        <Spinner size={32} />
        <p className="text-sm text-text-tertiary animate-pulse-soft">Loading...</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return children
}

// ✅ Blocks non-admins from /admin route
function RequireAdmin({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="flex flex-col items-center gap-3">
        <Spinner size={32} />
        <p className="text-sm text-text-tertiary animate-pulse-soft">Loading...</p>
      </div>
    </div>
  )
  if (!user)          return <Navigate to="/login" replace />
  if (!user.isAdmin)  return <Navigate to="/projects" replace />
  return children
}

function ProjectLayout() {
  const { projectId } = useParams()
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar projectId={projectId} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header projectId={projectId} />
        <main className="flex-1 overflow-auto p-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}

function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Analytics />
      <OfflineSync />
      <AuthProvider>
        <ProjectProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                fontFamily: 'var(--font-sans)',
                fontSize: '14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-surface)',
                color: 'var(--color-text-primary)',
                border: '1px solid var(--color-border)',
                boxShadow: 'var(--shadow-lg)',
              },
              duration: 3500,
            }}
          />
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/"                      element={<PageTransition><LandingPage /></PageTransition>} />
              <Route path="/login"                 element={<PageTransition><LoginPage /></PageTransition>} />
              <Route path="/register"              element={<PageTransition><RegisterPage /></PageTransition>} />
              <Route path="/forgot-password"       element={<PageTransition><ForgotPasswordPage /></PageTransition>} />
              <Route path="/reset-password/:token" element={<PageTransition><ResetPasswordPage /></PageTransition>} />

              {/* Admin route — only accessible if isAdmin: true */}
              <Route path="/admin" element={<RequireAdmin><PageTransition><AdminPage /></PageTransition></RequireAdmin>} />

              <Route path="/projects" element={<RequireAuth><PageTransition><ProjectsPage /></PageTransition></RequireAuth>} />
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
          </AnimatePresence>
        </ProjectProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}