import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { useAuth } from '@/context/AuthContext'
import {
  Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
  Avatar, AvatarFallback, Badge, Spinner, SelectField, Separator,
} from '@/components/ui'
import { Copy, RefreshCw, UserMinus, Trash2 } from 'lucide-react'
import { projectsApi, authApi } from '@/utils/api'
import { cn } from '@/lib/utils'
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

  if (!currentProject) return (
    <div className="flex justify-center py-20">
      <Spinner />
    </div>
  )

  const isOwnerOrAdmin = ['owner', 'admin'].includes(role)

  return (
    <div className="p-7 max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-tertiary mt-1">Manage your project and account</p>
      </div>

      {/* Project details */}
      {isOwnerOrAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Project details</CardTitle>
            <CardDescription>Update your project's name, location, budget, and currency.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProject} className="space-y-4">
              <Input label="Project name" value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} required />
              <Input label="Location" value={pForm.location} onChange={e => setPForm(p => ({ ...p, location: e.target.value }))} />
              <Input label="Description" value={pForm.description} onChange={e => setPForm(p => ({ ...p, description: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Budget" type="number" value={pForm.budget} onChange={e => setPForm(p => ({ ...p, budget: e.target.value }))} />
                <SelectField
                  label="Currency"
                  value={pForm.currency}
                  onChange={e => setPForm(p => ({ ...p, currency: e.target.value }))}
                >
                  <option value="INR">INR ₹</option>
                  <option value="USD">USD $</option>
                  <option value="EUR">EUR €</option>
                </SelectField>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" loading={saving}>Save changes</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Invite code */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Invite collaborators</CardTitle>
          <CardDescription>Share this code with anyone to let them join the project.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2.5">
            <div className="flex-1 px-4 py-2.5 bg-surface-2 rounded-lg font-mono text-lg font-semibold tracking-widest text-accent">
              {inviteCode}
            </div>
            <Button variant="ghost" size="sm" onClick={copyInvite}>
              <Copy size={14} className="mr-1.5" />
              Copy
            </Button>
            {isOwnerOrAdmin && (
              <Button variant="ghost" size="sm" onClick={regenerateInvite} disabled={regenerating}>
                {regenerating ? <Spinner size={13} className="mr-1.5" /> : <RefreshCw size={14} className="mr-1.5" />}
                Regenerate
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Members */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Members ({currentProject.members?.length})</CardTitle>
          <CardDescription>People who have access to this project.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-0 divide-y divide-border">
          {currentProject.members?.map(m => {
            const initials = m.user?.name
              ? m.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              : '?'
            return (
              <div key={m._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-accent/15 text-accent text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {m.user?.name}
                    {m.user?._id === user?._id && (
                      <span className="text-[11px] text-text-tertiary ml-1.5">(you)</span>
                    )}
                  </p>
                  <p className="text-xs text-text-tertiary truncate">{m.user?.email}</p>
                </div>
                <Badge variant={m.role === 'owner' ? 'warning' : 'secondary'}>
                  {m.role}
                </Badge>
                {isOwnerOrAdmin && m.role !== 'owner' && m.user?._id !== user?._id && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-danger hover:text-danger hover:bg-danger-light"
                    onClick={() => removeMember(m.user._id, m.user.name)}
                  >
                    <UserMinus size={15} />
                  </Button>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Your profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Your profile</CardTitle>
          <CardDescription>Update your personal information.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input label="Name" value={profileForm.name} onChange={e => setProfileForm({ name: e.target.value })} required />
            <Input label="Email" value={user?.email || ''} disabled className="opacity-60" />
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={savingProfile}>Update profile</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Change password</CardTitle>
          <CardDescription>Update your account password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input label="Current password" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required />
            <Input label="New password (min 6 chars)" type="password" value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} required minLength={6} />
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={savingPw}>Change password</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Danger zone */}
      {role === 'owner' && (
        <Card className="border-danger/30">
          <CardHeader>
            <CardTitle className="text-[15px] text-danger">Danger zone</CardTitle>
            <CardDescription>Archiving will hide this project from your dashboard. All data is preserved.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" size="sm" onClick={archiveProject}>
              <Trash2 size={14} className="mr-1.5" />
              Archive project
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
