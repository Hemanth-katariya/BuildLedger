import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Receipt, FolderOpen, Users, BarChart2, Settings, LogOut, HardHat, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useProjects } from '../../context/ProjectContext'
import { Avatar } from '../ui'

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
    <aside style={{ width:240, flexShrink:0, background:'var(--sidebar-bg)', color: 'var(--sidebar-text)', display:'flex', flexDirection:'column', height:'100vh', position:'sticky', top:0, zIndex: 20 }}>
      <div style={{ padding:'20px 24px', borderBottom:'1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ width:32, height:32, background:'var(--accent)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <HardHat size={18} color="#fff" />
        </div>
        <span style={{ fontWeight:700, fontSize:'18px', color: 'var(--sidebar-text-active)', letterSpacing:'-0.02em' }}>BuildLedger</span>
      </div>

      <nav style={{ flex:1, padding:'24px 16px', overflowY:'auto' }}>
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={projectId ? `/projects/${projectId}/${to}` : '/projects'}
            style={({ isActive }) => ({ 
              display:'flex', alignItems:'center', gap:12, padding:'10px 16px', borderRadius:'var(--radius-sm)', 
              fontSize:'15px', fontWeight:500, 
              color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)', 
              background: isActive ? 'var(--sidebar-hover)' : 'transparent', 
              borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
              marginBottom: 4, transition:'all 0.2s', textDecoration:'none' 
            })}>
            <Icon size={18} color={label === 'Settings' ? undefined : 'inherit'} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding:'16px 20px', borderTop:'1px solid rgba(255,255,255,0.05)' }}>
        <button onClick={() => { logout(); navigate('/login') }}
          style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px', borderRadius:'var(--radius-sm)', border:'none', background:'none', fontSize:'14px', color:'var(--sidebar-text)', cursor:'pointer', transition: 'background 0.2s' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.background = 'var(--sidebar-hover)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--sidebar-text)'; e.currentTarget.style.background = 'transparent' }}>
           {user?.isAdmin && (
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/admin') }}
              style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px', borderRadius:'var(--radius-sm)', border:'none', background:'none', fontSize:'14px', color:'var(--accent)', cursor:'pointer', marginBottom:4 }}
            >
              <ShieldCheck size={16} /> Admin panel
            </button>
          )}
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  )
}
