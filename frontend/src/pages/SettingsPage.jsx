import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { useAuth } from '../context/AuthContext'
import { Btn, Input, Card, Avatar, Badge, Spinner } from '../components/ui'
import { Copy, RefreshCw, UserMinus, Trash2 } from 'lucide-react'
import { projectsApi, authApi } from '../utils/api'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const { projectId } = useParams()
  const { currentProject, fetchProject, updateProject } = useProjects()
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()

  const [pForm, setPForm] = useState({ name: '', description: '', location: '', budget: '', currency: 'INR' })
  const [profileForm, setProfileForm] = useState({ name: '' })
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' })
  const [saving, setSaving] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPw, setSavingPw] = useState(false)
  const [inviteCode, setInviteCode] = useState('')
  const [regenerating, setRegenerating] = useState(false)
  const [role, setRole] = useState('member')

  useEffect(() => {
    fetchProject(projectId).then(({ project, role: r }) => {
      setPForm({ name: project.name, description: project.description || '', location: project.location || '', budget: project.budget || '', currency: project.currency || 'INR' })
      setInviteCode(project.inviteCode)
      setRole(r)
    })
    setProfileForm({ name: user?.name || '' })
  }, [projectId, user])

  const handleSaveProject = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      await updateProject(projectId, { ...pForm, budget: parseFloat(pForm.budget) || 0 })
      toast.success('Project updated')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault(); setSavingProfile(true)
    try {
      const res = await authApi.updateMe({ name: profileForm.name })
      updateUser(res.data.user)
      toast.success('Profile updated')
    } catch { toast.error('Failed to update profile') }
    finally { setSavingProfile(false) }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault(); setSavingPw(true)
    try {
      await authApi.changePassword(pwForm)
      toast.success('Password changed')
      setPwForm({ currentPassword: '', newPassword: '' })
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSavingPw(false) }
  }

  const copyInvite = () => { navigator.clipboard.writeText(inviteCode); toast.success('Invite code copied!') }

  const regenerateInvite = async () => {
    if (!confirm('Regenerate invite code? The old one will stop working.')) return
    setRegenerating(true)
    try {
      const res = await projectsApi.regenerateInvite(projectId)
      setInviteCode(res.data.inviteCode)
      toast.success('New invite code generated')
    } catch { toast.error('Failed') }
    finally { setRegenerating(false) }
  }

  const removeMember = async (userId, userName) => {
    if (!confirm(`Remove ${userName} from this project?`)) return
    try {
      await projectsApi.removeMember(projectId, userId)
      toast.success(`${userName} removed`)
      fetchProject(projectId)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
  }

  const archiveProject = async () => {
    if (!confirm('Archive this project? Data is preserved but it will be hidden from your dashboard.')) return
    try {
      await projectsApi.archive(projectId)
      toast.success('Project archived')
      navigate('/projects')
    } catch { toast.error('Failed') }
  }

  if (!currentProject) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner /></div>

  const isOwnerOrAdmin = ['owner', 'admin'].includes(role)

  return (
    <div style={{ padding: '28px 32px', maxWidth: 700 }}>
      <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: 28 }}>Settings</h1>

      {/* Project details */}
      {isOwnerOrAdmin && (
        <Card style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 18 }}>Project details</h2>
          <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input label="Project name" value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} required />
            <Input label="Location" value={pForm.location} onChange={e => setPForm(p => ({ ...p, location: e.target.value }))} />
            <Input label="Description" value={pForm.description} onChange={e => setPForm(p => ({ ...p, description: e.target.value }))} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Budget" type="number" value={pForm.budget} onChange={e => setPForm(p => ({ ...p, budget: e.target.value }))} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>Currency</label>
                <select value={pForm.currency} onChange={e => setPForm(p => ({ ...p, currency: e.target.value }))}
                  style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '14px', background: 'var(--surface)' }}>
                  <option value="INR">INR ₹</option><option value="USD">USD $</option><option value="EUR">EUR €</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Btn type="submit" loading={saving} size="sm">Save changes</Btn>
            </div>
          </form>
        </Card>
      )}

      {/* Invite code */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 6 }}>Invite collaborators</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: 14 }}>Share this code with anyone to let them join the project.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 600, letterSpacing: '0.15em', color: 'var(--accent)' }}>
            {inviteCode}
          </div>
          <Btn variant="ghost" size="sm" icon={<Copy size={14} />} onClick={copyInvite}>Copy</Btn>
          {isOwnerOrAdmin && (
            <Btn variant="ghost" size="sm" icon={regenerating ? <Spinner size={13} /> : <RefreshCw size={14} />} onClick={regenerateInvite} disabled={regenerating}>Regenerate</Btn>
          )}
        </div>
      </Card>

      {/* Members */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 16 }}>Members ({currentProject.members?.length})</h2>
        {currentProject.members?.map(m => (
          <div key={m._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <Avatar name={m.user?.name} size={34} />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '14px', fontWeight: 500 }}>
                {m.user?.name}
                {m.user?._id === user?._id && <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginLeft: 6 }}>(you)</span>}
              </p>
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{m.user?.email}</p>
            </div>
            <Badge color={m.role === 'owner' ? 'var(--accent-dark)' : 'var(--text-secondary)'} bg={m.role === 'owner' ? 'var(--accent-light)' : 'var(--surface-2)'}>{m.role}</Badge>
            {isOwnerOrAdmin && m.role !== 'owner' && m.user?._id !== user?._id && (
              <button onClick={() => removeMember(m.user._id, m.user.name)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)', padding: 4 }}>
                <UserMinus size={15} />
              </button>
            )}
          </div>
        ))}
      </Card>

      {/* Your profile */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 18 }}>Your profile</h2>
        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Name" value={profileForm.name} onChange={e => setProfileForm({ name: e.target.value })} required />
          <Input label="Email" value={user?.email || ''} disabled style={{ opacity: 0.6 }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Btn type="submit" loading={savingProfile} size="sm">Update profile</Btn>
          </div>
        </form>
      </Card>

      {/* Change password */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 18 }}>Change password</h2>
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Current password" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required />
          <Input label="New password (min 6 chars)" type="password" value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} required minLength={6} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Btn type="submit" loading={savingPw} size="sm">Change password</Btn>
          </div>
        </form>
      </Card>

      {/* Danger zone */}
      {role === 'owner' && (
        <Card style={{ borderColor: '#f5c6c2' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 6, color: 'var(--red)' }}>Danger zone</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: 14 }}>Archiving will hide this project from your dashboard. All data is preserved.</p>
          <Btn variant="danger" size="sm" icon={<Trash2 size={14} />} onClick={archiveProject}>Archive project</Btn>
        </Card>
      )}
    </div>
  )
}
