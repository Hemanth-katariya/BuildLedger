import { useAuth } from '../../context/AuthContext'
import { useProjects } from '../../context/ProjectContext'
import { Bell, Search, Menu } from 'lucide-react'
import { Avatar } from '../ui'

export default function Header({ projectId }) {
  const { user } = useAuth()
  const { currentProject } = useProjects()

  return (
    <header style={{ 
      height: '60px', 
      background: 'var(--surface)', 
      borderBottom: '1px solid var(--border)', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'sticky',
      top: 0,
      zIndex: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
          <Menu size={20} />
        </button>
        {currentProject && (
          <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {currentProject.name}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input 
            type="text" 
            placeholder="Search..." 
            style={{ 
              padding: '6px 10px 6px 32px', 
              borderRadius: '20px', 
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              fontSize: '13px',
              outline: 'none',
              width: '200px'
            }} 
          />
        </div>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', position: 'relative' }}>
          <Bell size={18} />
          <span style={{ position: 'absolute', top: 0, right: 0, width: 8, height: 8, background: 'var(--red)', borderRadius: '50%' }}></span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Avatar name={user?.name} size={32} />
          <span style={{ fontSize: '14px', fontWeight: 500 }}>{user?.name?.split(' ')[0]}</span>
        </div>
      </div>
    </header>
  )
}
