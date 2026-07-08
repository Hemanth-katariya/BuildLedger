import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Receipt, FolderOpen, Users, BarChart2, Settings, LogOut, HardHat, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useProjects } from '@/context/ProjectContext'
import { cn } from '@/lib/utils'

const NAV = [
  { to: 'dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: 'expenses',   icon: Receipt,         label: 'Expenses' },
  { to: 'documents',  icon: FolderOpen,      label: 'Documents' },
  { to: 'vendors',    icon: Users,           label: 'Vendors' },
  { to: 'analytics',  icon: BarChart2,       label: 'Analytics' },
  { to: 'settings',   icon: Settings,        label: 'Settings' },
]

export default function Sidebar({ projectId }) {
  const { user, logout } = useAuth()
  const { currentProject } = useProjects()
  const navigate = useNavigate()

  return (
    <aside className="w-60 shrink-0 bg-sidebar text-sidebar-foreground flex flex-col h-screen sticky top-0 z-20">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/5 flex items-center gap-3">
        <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
          <HardHat size={18} className="text-white" />
        </div>
        <span className="font-bold text-lg text-white tracking-tight">BuildLedger</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={projectId ? `/projects/${projectId}/${to}` : '/projects'}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-4 py-2.5 rounded-lg text-[15px] font-medium',
              'transition-all duration-200 no-underline',
              isActive
                ? 'bg-sidebar-hover text-white border-l-2 border-accent'
                : 'text-sidebar-foreground hover:bg-sidebar-hover hover:text-white border-l-2 border-transparent'
            )}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="px-5 py-4 border-t border-white/5 space-y-1">
        {user?.isAdmin && (
          <button
            onClick={() => navigate('/admin')}
            className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-accent bg-transparent border-none cursor-pointer hover:bg-sidebar-hover transition-all duration-200"
          >
            <ShieldCheck size={16} />
            Admin panel
          </button>
        )}
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground bg-transparent border-none cursor-pointer hover:text-danger hover:bg-sidebar-hover transition-all duration-200"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
