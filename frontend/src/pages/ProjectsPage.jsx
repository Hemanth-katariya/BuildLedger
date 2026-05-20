import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { useAuth } from '../context/AuthContext'
import { Card, Btn, Modal, Input, Spinner, Empty, Avatar } from '../components/ui'
import { Plus, LogIn, HardHat, Users, LogOut } from 'lucide-react'
import { formatCurrency } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function ProjectsPage() {
  const { projects, fetchProjects, createProject, joinProject, loadingProjects, setCurrentProject } = useProjects()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', location: '', budget: '', currency: 'INR' })
  const [inviteCode, setInviteCode] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchProjects() }, [])

  const handleCreate = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const p = await createProject({ ...form, budget: parseFloat(form.budget) || 0 })
      setShowCreate(false)
      setForm({ name: '', description: '', location: '', budget: '', currency: 'INR' })
      toast.success('Project created!')
      setCurrentProject(p)
      navigate(`/projects/${p._id}/dashboard`)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleJoin = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const p = await joinProject(inviteCode.trim())
      setShowJoin(false); setInviteCode('')
      toast.success(`Joined "${p.name}"!`)
      setCurrentProject(p)
      navigate(`/projects/${p._id}/dashboard`)
    } catch (err) { toast.error(err.response?.data?.message || 'Invalid invite code') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>
      <div style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)', padding:'14px 28px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, background:'var(--accent)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}><HardHat size={17} color="#fff" /></div>
          <span style={{ fontWeight:700, fontSize:'15px' }}>BuildLedger</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ fontSize:'13px', color:'var(--text-secondary)' }}>Hi, {user?.name?.split(' ')[0]}</span>
          <button onClick={() => { logout(); navigate('/login') }} style={{ display:'flex', alignItems:'center', gap:5, border:'none', background:'none', fontSize:'13px', color:'var(--text-tertiary)', cursor:'pointer' }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>

      <div style={{ maxWidth:900, margin:'0 auto', padding:'36px 24px' }}>
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:28, flexWrap:'wrap', gap:12 }}>
          <div>
            <h1 style={{ fontSize:'24px', fontWeight:700, letterSpacing:'-0.02em' }}>Your projects</h1>
            <p style={{ color:'var(--text-secondary)', marginTop:4, fontSize:'14px' }}>Select a project or start a new one</p>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <Btn variant="ghost" icon={<LogIn size={15} />} onClick={() => setShowJoin(true)}>Join project</Btn>
            <Btn icon={<Plus size={15} />} onClick={() => setShowCreate(true)}>New project</Btn>
          </div>
        </div>

        {loadingProjects
          ? <div style={{ display:'flex', justifyContent:'center', padding:60 }}><Spinner size={28} /></div>
          : projects.length === 0
            ? <Empty icon="🏗️" title="No projects yet" subtitle="Create your first construction project to start tracking expenses."
                action={<Btn onClick={() => setShowCreate(true)} icon={<Plus size={15} />}>Create first project</Btn>} />
            : (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:16 }}>
                {projects.map(p => (
                  <Card key={p._id} onClick={() => { setCurrentProject(p); navigate(`/projects/${p._id}/dashboard`) }}>
                    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14 }}>
                      <div style={{ flex:1, minWidth:0 }}>
                        <h2 style={{ fontSize:'15px', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</h2>
                        {p.location && <p style={{ fontSize:'12px', color:'var(--text-tertiary)', marginTop:2 }}>📍 {p.location}</p>}
                      </div>
                      <div style={{ flexShrink:0, display:'flex', marginLeft:8 }}>
                        {p.members?.slice(0, 3).map((m, i) => (
                          <div key={m._id} style={{ marginLeft:i>0?-8:0, zIndex:3-i }}><Avatar name={m.user?.name} size={26} /></div>
                        ))}
                      </div>
                    </div>
                    {p.budget > 0 && (
                      <div style={{ marginBottom:12 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text-tertiary)', marginBottom:5 }}>
                          <span>Budget used</span>
                          <span>{Math.min(100, Math.round((p.totalSpent / p.budget) * 100))}%</span>
                        </div>
                        <div style={{ height:5, background:'var(--surface-2)', borderRadius:10, overflow:'hidden' }}>
                          <div style={{ height:'100%', borderRadius:10, width:`${Math.min(100,(p.totalSpent/p.budget)*100)}%`, background:p.totalSpent>p.budget*0.9?'var(--red)':p.totalSpent>p.budget*0.7?'var(--amber)':'var(--accent)' }} />
                        </div>
                      </div>
                    )}
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div>
                        <p style={{ fontSize:'11px', color:'var(--text-tertiary)', marginBottom:1 }}>Total spent</p>
                        <p style={{ fontSize:'16px', fontWeight:600 }}>{formatCurrency(p.totalSpent, p.currency)}</p>
                      </div>
                      <p style={{ fontSize:'12px', color:'var(--text-tertiary)' }}>
                        <Users size={11} style={{ marginRight:3, verticalAlign:'middle' }} />
                        {p.members?.length} member{p.members?.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create new project">
        <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <Input label="Project name *" placeholder="My house construction" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
          <Input label="Location" placeholder="Korba, CG" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
          <Input label="Description" placeholder="Optional notes" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Input label="Budget (optional)" type="number" placeholder="5000000" value={form.budget} onChange={e => setForm(p => ({ ...p, budget: e.target.value }))} min="0" />
            <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
              <label style={{ fontSize:'13px', fontWeight:500, color:'var(--text-secondary)' }}>Currency</label>
              <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))} style={{ padding:'8px 12px', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', fontSize:'14px', background:'var(--surface)' }}>
                <option value="INR">INR ₹</option><option value="USD">USD $</option><option value="EUR">EUR €</option>
              </select>
            </div>
          </div>
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:4 }}>
            <Btn variant="ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</Btn>
            <Btn type="submit" loading={saving}>Create project</Btn>
          </div>
        </form>
      </Modal>

      <Modal open={showJoin} onClose={() => setShowJoin(false)} title="Join a project">
        <form onSubmit={handleJoin} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <p style={{ fontSize:'13px', color:'var(--text-secondary)' }}>Ask the project owner for an 8-character invite code.</p>
          <Input label="Invite code" placeholder="e.g. AB12CD34" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} maxLength={8} required />
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
            <Btn variant="ghost" type="button" onClick={() => setShowJoin(false)}>Cancel</Btn>
            <Btn type="submit" loading={saving}>Join</Btn>
          </div>
        </form>
      </Modal>
    </div>
  )
}
