import { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Receipt, FolderOpen, Users, BarChart2,
  Settings, LogOut, HardHat, ShieldCheck, ChevronLeft, ChevronRight,
  FolderKanban, User
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'
import SignOutConfirmModal from '@/components/auth/SignOutConfirmModal'

const PROJECT_NAV = [
  { to: 'dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: 'expenses',   icon: Receipt,         label: 'Expenses' },
  { to: 'documents',  icon: FolderOpen,      label: 'Documents' },
  { to: 'vendors',    icon: Users,           label: 'Vendors' },
  { to: 'analytics',  icon: BarChart2,       label: 'Analytics' },
  { to: 'settings',   icon: Settings,        label: 'Settings' },
]

export default function Sidebar({ projectId }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  return (
    <>
      <aside
        className={cn(
          "shrink-0 bg-sidebar text-sidebar-foreground flex flex-col h-screen sticky top-0 z-30 transition-all duration-300 border-r border-white/10 select-none",
          collapsed ? "w-20" : "w-64"
        )}
      >
        {/* Logo & Open/Close Collapse Toggle */}
        <div className="h-20 px-5 border-b border-white/10 flex items-center justify-between">
          <div
            onClick={() => navigate('/projects')}
            className={cn("flex items-center gap-3 cursor-pointer overflow-hidden", collapsed && "justify-center w-full")}
          >
            <div className="w-10 h-10 shrink-0 bg-accent rounded-xl flex items-center justify-center shadow-glow">
              <HardHat size={20} className="text-black stroke-[2.5]" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-lg text-white tracking-tight">BuildLedger</span>
                <span className="text-[10px] uppercase font-mono tracking-widest text-text-tertiary -mt-1">Construction OS</span>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              className="p-1.5 rounded-lg text-text-tertiary hover:text-white hover:bg-white/5 transition-colors bg-transparent border-none cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
          )}
        </div>

        {/* Collapsed Toggle Button when sidebar is closed */}
        {collapsed && (
          <div className="px-3 py-2 flex justify-center border-b border-white/5">
            <button
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              className="p-2 rounded-lg text-text-tertiary hover:text-white hover:bg-white/10 transition-colors bg-transparent border-none cursor-pointer w-full flex justify-center"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 overflow-y-auto space-y-1.5">
          {/* Universal Projects Hub link */}
          <NavLink
            to="/projects"
            end
            title={collapsed ? "All Projects" : undefined}
            className={({ isActive }) => cn(
              'flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150 no-underline outline-none select-none border',
              isActive || location.pathname === '/projects'
                ? 'bg-white/10 text-white border-white/15 shadow-sm'
                : 'text-sidebar-foreground hover:bg-white/5 hover:text-white border-transparent'
            )}
          >
            <FolderKanban size={19} className="shrink-0 text-accent" />
            {!collapsed && <span>All Projects</span>}
          </NavLink>

          {/* Project Specific Links if inside a project */}
          {projectId && (
            <>
              {!collapsed && (
                <div className="pt-4 pb-1 px-3.5 text-[10px] uppercase tracking-widest font-mono text-text-tertiary">
                  Project Menu
                </div>
              )}
              {PROJECT_NAV.map(({ to, icon: Icon, label }) => {
                const targetPath = `/projects/${projectId}/${to}`
                const active = location.pathname.startsWith(targetPath)
                return (
                  <NavLink
                    key={to}
                    to={targetPath}
                    title={collapsed ? label : undefined}
                    className={cn(
                      'flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 no-underline outline-none select-none border',
                      active
                        ? 'bg-accent/15 text-accent border-accent/20 font-semibold shadow-sm'
                        : 'text-sidebar-foreground hover:bg-white/5 hover:text-white border-transparent'
                    )}
                  >
                    <Icon size={19} className="shrink-0" />
                    {!collapsed && <span>{label}</span>}
                  </NavLink>
                )
              })}
            </>
          )}
        </nav>

        {/* Bottom Section — User Profile Button & Admin / Sign Out */}
        <div className="p-3 border-t border-white/10 space-y-1 bg-surface/40">
          {user?.isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              title={collapsed ? "Admin Panel" : undefined}
              className={cn(
                "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-accent bg-transparent border-none cursor-pointer hover:bg-white/5 transition-all duration-200",
                collapsed && "justify-center px-0"
              )}
            >
              <ShieldCheck size={18} className="shrink-0" />
              {!collapsed && <span>Admin Panel</span>}
            </button>
          )}

          {/* Static User Info Display */}
          <div
            title={collapsed ? user?.name : undefined}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-white bg-white/5 border border-white/10 select-none",
              collapsed && "justify-center px-0"
            )}
          >
            <div className="w-8 h-8 rounded-lg bg-accent text-black font-bold text-xs flex items-center justify-center shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              </div>
            )}
          </div>

          {/* Sign out */}
          <button
            onClick={() => setConfirmSignOut(true)}
            title={collapsed ? "Sign out" : undefined}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-sidebar-foreground bg-transparent border-none cursor-pointer hover:text-danger hover:bg-danger/10 transition-all duration-200",
              collapsed && "justify-center px-0"
            )}
          >
            <LogOut size={18} className="shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => { logout(); navigate('/login') }}
      />
    </>
  )
}
