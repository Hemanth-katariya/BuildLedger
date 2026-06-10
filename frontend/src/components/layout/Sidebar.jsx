
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Receipt, FolderOpen, Users, BarChart2, Settings, LogOut, HardHat } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useProjects } from '../../context/ProjectContext'
import { Avatar } from '../ui'
import { LayoutDashboard, Receipt, FolderOpen, Users, BarChart2, Settings, LogOut, HardHat, ShieldCheck } from 'lucide-react'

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
    <aside style={{ width:220, flexShrink:0, background:'var(--surface)', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', height:'100vh', position:'sticky', top:0 }}>
      <div style={{ padding:'20px 18px 16px', borderBottom:'1px solid var(--border)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ width:30, height:30, background:'var(--accent)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <HardHat size={16} color="#fff" />
          </div>
          <span style={{ fontWeight:700, fontSize:'15px', letterSpacing:'-0.02em' }}>BuildLedger</span>
        </div>
        {currentProject && (
          <div style={{ marginTop:12, padding:'8px 10px', background:'var(--accent-light)', borderRadius:'var(--radius-sm)', cursor:'pointer' }} onClick={() => navigate('/projects')}>
            <p style={{ fontSize:'11px', color:'var(--accent-dark)', fontWeight:500, textTransform:'uppercase', letterSpacing:'0.06em' }}>Active project</p>
            <p style={{ fontSize:'13px', fontWeight:600, color:'var(--accent-dark)', marginTop:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{currentProject.name}</p>
          </div>
        )}
      </div>

      <nav style={{ flex:1, padding:'10px', overflowY:'auto' }}>
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={projectId ? `/projects/${projectId}/${to}` : '/projects'}
            style={({ isActive }) => ({ display:'flex', alignItems:'center', gap:9, padding:'8px 10px', borderRadius:'var(--radius-sm)', fontSize:'14px', fontWeight:500, color:isActive?'var(--accent)':'var(--text-secondary)', background:isActive?'var(--accent-light)':'transparent', marginBottom:2, transition:'all 0.12s', textDecoration:'none' })}>
            <Icon size={16} />{label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding:'12px 14px', borderTop:'1px solid var(--border)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:8 }}>
          <Avatar name={user?.name} size={30} />
          <div style={{ overflow:'hidden' }}>
            <p style={{ fontSize:'13px', fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.name}</p>
            <p style={{ fontSize:'11px', color:'var(--text-tertiary)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.email}</p>
          </div>
        </div>
        <button onClick={() => { logout(); navigate('/login') }}
          style={{ display:'flex', alignItems:'center', gap:7, width:'100%', padding:'7px 10px', borderRadius:'var(--radius-sm)', border:'none', background:'none', fontSize:'13px', color:'var(--text-tertiary)', cursor:'pointer' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-tertiary)'}>
           {user?.isAdmin && (
  <button
    onClick={() => navigate('/admin')}
    style={{ display:'flex', alignItems:'center', gap:7, width:'100%', padding:'7px 10px', borderRadius:'var(--radius-sm)', border:'none', background:'none', fontSize:'13px', color:'var(--accent)', cursor:'pointer', marginBottom:4 }}
  >
    <ShieldCheck size={14} /> Admin panel
  </button>
)}
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </aside>
  )
}
