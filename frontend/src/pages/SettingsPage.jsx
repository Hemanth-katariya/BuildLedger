import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { useAuth } from '@/context/AuthContext'
import {
  Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
  Avatar, AvatarFallback, Badge, Spinner, SelectField, Separator,
} from '@/components/ui'
import {
  Copy, RefreshCw, UserMinus, Trash2, Shield, User, ArchiveRestore, Eye, EyeOff, Lock,
  CheckCircle, XCircle, Clock, Receipt as ReceiptIcon, History, UserPlus, ShieldAlert,
} from 'lucide-react'
import { projectsApi, authApi } from '@/utils/api'
import { formatCurrency, formatDate, CATEGORIES } from '@/utils/helpers'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const { projectId } = useParams()
  const { currentProject, fetchProject, updateProject } = useProjects()
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()

  const [pForm, setPForm] = useState({ name: '', description: '', location: '', budget: '', currency: 'INR', gstin: '', requireJoinApproval: false })
  const [categoryBudgets, setCategoryBudgets] = useState({})
  const [saving, setSaving] = useState(false)
  const [inviteCode, setInviteCode] = useState('')
  const [regenerating, setRegenerating] = useState(false)
  const [role, setRole] = useState('member')

  // Join requests (gated invite-join) — owner/admin review
  const [joinRequests, setJoinRequests] = useState([])
  const [reviewingJoinId, setReviewingJoinId] = useState(null)

  // Project audit log
  const [auditLogs, setAuditLogs] = useState(null)
  const [loadingAudit, setLoadingAudit] = useState(false)

  // User Profile & Security States
  const [userName, setUserName] = useState(user?.name || '')
  const [savingName, setSavingName] = useState(false)
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deletingAcc, setDeletingAcc] = useState(false)

  // Access request state (for viewers)
  const [accessMsg, setAccessMsg] = useState('')
  const [submittingReq, setSubmittingReq] = useState(false)
  const [myRequest, setMyRequest] = useState(null)
  // Access request review state (for owners/admins)
  const [reviewingReqId, setReviewingReqId] = useState(null)

  useEffect(() => {
    if (user?.name) setUserName(user.name)
  }, [user?.name])

  useEffect(() => {
    fetchProject(projectId).then(({ project, role: r }) => {
      setPForm({
        name: project.name,
        description: project.description || '',
        location: project.location || '',
        budget: project.budget || '',
        currency: project.currency || 'INR',
        gstin: project.gstin || '',
        requireJoinApproval: Boolean(project.requireJoinApproval),
      })
      setCategoryBudgets(project.categoryBudgets || {})
      setInviteCode(project.inviteCode)
      setRole(r)
      setJoinRequests(project.joinRequests || [])
      // Find this user's latest access request
      if (project.accessRequests && user) {
        const myReq = [...(project.accessRequests || [])]
          .reverse()
          .find(ar => (ar.user?._id || ar.user)?.toString() === user._id?.toString())
        setMyRequest(myReq || null)
      }
    })
  }, [projectId])

  const handleSaveProject = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      await updateProject(projectId, { ...pForm, budget: parseFloat(pForm.budget) || 0, categoryBudgets })
      toast.success('Project updated')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleReviewJoinRequest = async (reqId, status) => {
    setReviewingJoinId(reqId)
    try {
      await projectsApi.reviewJoinRequest(projectId, reqId, status)
      toast.success(status === 'approved' ? 'Join request approved!' : 'Join request rejected')
      const { project } = await fetchProject(projectId)
      setJoinRequests(project.joinRequests || [])
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setReviewingJoinId(null) }
  }

  const loadAuditLog = async () => {
    setLoadingAudit(true)
    try {
      const res = await projectsApi.auditLog(projectId)
      setAuditLogs(res.data.logs)
    } catch { toast.error('Failed to load audit log') }
    finally { setLoadingAudit(false) }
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

  const changeMemberRole = async (userId, newRole) => {
    try {
      await projectsApi.updateMemberRole(projectId, userId, newRole)
      toast.success(`Role updated to ${newRole}`)
      fetchProject(projectId)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update role') }
  }

  const handleRequestAccess = async (e) => {
    e.preventDefault()
    setSubmittingReq(true)
    try {
      await projectsApi.requestAccess(projectId, accessMsg)
      toast.success('Request sent! The project owner will review it.')
      setMyRequest({ status: 'pending', message: accessMsg })
      setAccessMsg('')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to send request') }
    finally { setSubmittingReq(false) }
  }

  const handleReviewRequest = async (reqId, status) => {
    setReviewingReqId(reqId)
    try {
      await projectsApi.reviewAccessRequest(projectId, reqId, status)
      toast.success(status === 'approved' ? 'Access granted!' : 'Request rejected')
      fetchProject(projectId)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setReviewingReqId(null) }
  }

  const archiveProject = async () => {
    if (!confirm('Archive this project? Data is preserved but it will be hidden from your active dashboard.')) return
    try {
      await projectsApi.archive(projectId)
      toast.success('Project archived successfully')
      window.location.reload()
    } catch { toast.error('Failed to archive project') }
  }

  const unarchiveProjectHandler = async () => {
    try {
      await projectsApi.unarchive(projectId)
      toast.success('Project unarchived successfully')
      window.location.reload()
    } catch { toast.error('Failed to unarchive project') }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    if (!userName.trim()) return toast.error('Full name is required')
    setSavingName(true)
    try {
      const res = await authApi.updateMe({ name: userName.trim() })
      updateUser(res.data.user)
      toast.success('Profile name updated successfully')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally { setSavingName(false) }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!pwdForm.currentPassword || !pwdForm.newPassword) return toast.error('Please fill all password fields')
    if (pwdForm.newPassword !== pwdForm.confirmPassword) return toast.error('New passwords do not match')
    if (pwdForm.newPassword.length < 6) return toast.error('New password must be at least 6 characters')
    setSavingPwd(true)
    try {
      await authApi.changePassword({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword })
      toast.success('Password changed successfully')
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally { setSavingPwd(false) }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return toast.error('Please type DELETE to confirm')
    setDeletingAcc(true)
    try {
      await authApi.deleteAccount({ confirmation: 'DELETE' })
      toast.success('Account deleted successfully')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete account')
      setDeletingAcc(false)
    }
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
              <Input
                label="GSTIN (optional)"
                placeholder="22AAAAA0000A1Z5"
                value={pForm.gstin}
                onChange={e => setPForm(p => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                className="font-mono"
              />
              <p className="text-xs text-text-tertiary -mt-2">Included in CSV exports so accountants can file against it.</p>

              <Separator />

              <div>
                <p className="text-sm font-semibold text-text-primary mb-1">Category budgets (optional)</p>
                <p className="text-xs text-text-tertiary mb-3">Set a spending target per category to catch overruns early on the Dashboard.</p>
                <div className="grid grid-cols-2 gap-3">
                  {CATEGORIES.map(cat => (
                    <div key={cat} className="space-y-1">
                      <label className="text-xs font-medium text-text-secondary">{cat}</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="No target"
                        value={categoryBudgets[cat] ?? ''}
                        onChange={e => setCategoryBudgets(cb => ({ ...cb, [cat]: e.target.value === '' ? undefined : Number(e.target.value) }))}
                        className="flex h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <label className="flex items-start gap-3 p-3 rounded-xl bg-surface-2 border border-white/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pForm.requireJoinApproval}
                  onChange={e => setPForm(p => ({ ...p, requireJoinApproval: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded border-border text-accent focus:ring-accent accent-accent"
                />
                <span className="text-xs text-text-secondary">
                  <strong className="text-white flex items-center gap-1.5 mb-0.5"><ShieldAlert size={13} className="text-accent" /> Require approval to join</strong>
                  When on, sharing the invite code no longer grants instant access — anyone who uses it is queued below until you approve them.
                </span>
              </label>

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
            const canEditRole =
              !!m.user?._id &&
              m.role !== 'owner' &&
              m.user._id !== user?._id &&
              (role === 'owner' || m.role !== 'admin')
            const canRemoveMember =
              role === 'owner' &&
              !!m.user?._id &&
              m.role !== 'owner' &&
              m.user._id !== user?._id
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
                {(role === 'owner' || (role === 'admin' && m.role !== 'admin')) && m.role !== 'owner' && m.user?._id && m.user._id !== user?._id ? (
                  <select
                    value={m.role}
                    onChange={e => changeMemberRole(m.user._id, e.target.value)}
                    className="text-xs font-medium rounded-md px-2 py-1 border border-border bg-surface-2 text-text-primary focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
                  >
                    <option value="viewer">viewer</option>
                    <option value="member">member</option>
                    {role === 'owner' && <option value="admin">admin</option>}
                  </select>
                ) : (
                  <Badge variant={m.role === 'owner' ? 'warning' : 'secondary'}>
                    {m.role}
                  </Badge>
                )}
                {role === 'owner' && m.role !== 'owner' && m.user?._id && m.user._id !== user?._id && (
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

      {/* Viewer: request edit access panel */}
      {role === 'viewer' && (
        <Card className="border-accent/30 bg-accent/5">
          <CardHeader>
            <CardTitle className="text-[15px] flex items-center gap-2">
              <Lock size={15} className="text-accent" />
              View-Only Access
            </CardTitle>
            <CardDescription>
              You can view all project data but cannot add, edit, or delete records.
              {myRequest?.status === 'pending' && ' Your request for edit access is pending review.'}
              {myRequest?.status === 'approved' && ' Your access was upgraded — please refresh.'}
              {myRequest?.status === 'rejected' && ' Your previous request was rejected. You can submit a new one.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {myRequest?.status === 'pending' ? (
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Clock size={15} className="text-accent animate-pulse" />
                Request pending owner review…
              </div>
            ) : (
              <form onSubmit={handleRequestAccess} className="space-y-3">
                <textarea
                  value={accessMsg}
                  onChange={e => setAccessMsg(e.target.value)}
                  placeholder="Optional: tell the owner why you need edit access"
                  maxLength={300}
                  rows={2}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all resize-none"
                />
                <Button type="submit" size="sm" loading={submittingReq}>
                  Request edit access
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* Owner/Admin: pending join requests (only relevant when requireJoinApproval is on) */}
      {isOwnerOrAdmin && joinRequests.some(jr => jr.status === 'pending') && (
        <Card className="border-accent/20">
          <CardHeader>
            <CardTitle className="text-[15px] flex items-center gap-2">
              <UserPlus size={15} className="text-accent" />
              Pending Join Requests
            </CardTitle>
            <CardDescription>These people used your invite code and are waiting for approval.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y divide-border">
            {joinRequests.filter(jr => jr.status === 'pending').map(jr => {
              const jrUser = jr.user
              const jrInitials = jrUser?.name ? jrUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'
              return (
                <div key={jr._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-accent/15 text-accent text-xs font-semibold">{jrInitials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{jrUser?.name}</p>
                    <p className="text-xs text-text-tertiary truncate">{jrUser?.email}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm" variant="ghost"
                      className="h-8 text-success hover:bg-success-light hover:text-success"
                      disabled={reviewingJoinId === jr._id} loading={reviewingJoinId === jr._id}
                      onClick={() => handleReviewJoinRequest(jr._id, 'approved')}
                    >
                      <CheckCircle size={14} className="mr-1" /> Approve
                    </Button>
                    <Button
                      size="sm" variant="ghost"
                      className="h-8 text-danger hover:bg-danger-light hover:text-danger"
                      disabled={reviewingJoinId === jr._id}
                      onClick={() => handleReviewJoinRequest(jr._id, 'rejected')}
                    >
                      <XCircle size={14} className="mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* Owner/Admin: pending access requests */}
      {isOwnerOrAdmin && currentProject.accessRequests?.some(ar => ar.status === 'pending') && (
        <Card className="border-accent/20">
          <CardHeader>
            <CardTitle className="text-[15px] flex items-center gap-2">
              <Clock size={15} className="text-accent" />
              Pending Access Requests
            </CardTitle>
            <CardDescription>These viewers have requested edit (member) access.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y divide-border">
            {currentProject.accessRequests
              .filter(ar => ar.status === 'pending')
              .map(ar => {
                const arUser = ar.user
                const arInitials = arUser?.name
                  ? arUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                  : '?'
                return (
                  <div key={ar._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-accent/15 text-accent text-xs font-semibold">{arInitials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{arUser?.name}</p>
                      <p className="text-xs text-text-tertiary truncate">{arUser?.email}</p>
                      {ar.message && (
                        <p className="text-xs text-text-secondary mt-0.5 italic">"{ar.message}"</p>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-success hover:bg-success-light hover:text-success"
                        disabled={reviewingReqId === ar._id}
                        loading={reviewingReqId === ar._id}
                        onClick={() => handleReviewRequest(ar._id, 'approved')}
                      >
                        <CheckCircle size={14} className="mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-danger hover:bg-danger-light hover:text-danger"
                        disabled={reviewingReqId === ar._id}
                        onClick={() => handleReviewRequest(ar._id, 'rejected')}
                      >
                        <XCircle size={14} className="mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                )
              })}
          </CardContent>
        </Card>
      )}

      {/* Account Profile Settings */}
      <Card className="border-white/10 bg-surface-2/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px] text-white flex items-center gap-2">
            <User size={16} className="text-accent" />
            Account Profile Settings
          </CardTitle>
          <CardDescription>
            Update your display name. Email address is permanent for security.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleUpdateProfile}>
          <CardContent className="space-y-4">
            <Input
              label="Full Name"
              value={userName}
              onChange={e => setUserName(e.target.value)}
              placeholder="Your Full Name"
              required
            />
            <Input
              label="Email Address (Read-Only)"
              value={user?.email || ''}
              disabled
              className="opacity-60"
            />
          </CardContent>
          <CardFooter className="pt-0">
            <Button type="submit" size="sm" loading={savingName}>Save Profile</Button>
          </CardFooter>
        </form>
      </Card>

      {/* Security / Password Change */}
      <Card className="border-white/10 bg-surface-2/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px] text-white flex items-center gap-2">
            <Shield size={16} className="text-accent" />
            Change Account Password
          </CardTitle>
          <CardDescription>
            Ensure your account uses a strong, unique password.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleChangePassword}>
          <CardContent className="space-y-4">
            <div className="relative">
              <Input
                label="Current Password"
                type={showPwd ? 'text' : 'password'}
                value={pwdForm.currentPassword}
                onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-[34px] text-text-tertiary hover:text-white"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <Input
              label="New Password"
              type={showPwd ? 'text' : 'password'}
              value={pwdForm.newPassword}
              onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              placeholder="Min. 6 characters"
            />
            <Input
              label="Confirm New Password"
              type={showPwd ? 'text' : 'password'}
              value={pwdForm.confirmPassword}
              onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              placeholder="Repeat new password"
            />
          </CardContent>
          <CardFooter className="pt-0">
            <Button type="submit" size="sm" loading={savingPwd}>Change Password</Button>
          </CardFooter>
        </form>
      </Card>

      {/* Project Danger zone */}
      {role === 'owner' && (
        <Card className="border-danger/30">
          <CardHeader>
            <CardTitle className="text-[15px] text-danger">Project Lifecycle & Archive</CardTitle>
            <CardDescription>
              {currentProject?.isArchived
                ? 'This project is currently archived. You can restore it to your active dashboard.'
                : 'Archiving will hide this project from your active dashboard. All data is preserved.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {currentProject?.isArchived ? (
              <Button variant="outline" size="sm" onClick={unarchiveProjectHandler} className="border-accent text-accent hover:bg-accent/10">
                <ArchiveRestore size={14} className="mr-1.5" />
                Unarchive Project
              </Button>
            ) : (
              <Button variant="destructive" size="sm" onClick={archiveProject}>
                <Trash2 size={14} className="mr-1.5" />
                Archive Project
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Project audit log — who deleted/approved/rejected what, and when */}
      {isOwnerOrAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px] flex items-center gap-2">
              <History size={15} className="text-accent" />
              Project Audit Log
            </CardTitle>
            <CardDescription>A record of deletions, approvals, and archives for this project — useful when a payment is disputed.</CardDescription>
          </CardHeader>
          <CardContent>
            {auditLogs === null ? (
              <Button variant="outline" size="sm" onClick={loadAuditLog} loading={loadingAudit}>
                Load audit log
              </Button>
            ) : auditLogs.length === 0 ? (
              <p className="text-sm text-text-tertiary py-2">No recorded actions yet.</p>
            ) : (
              <div className="space-y-0 divide-y divide-border max-h-[320px] overflow-y-auto">
                {auditLogs.map(log => (
                  <div key={log._id} className="py-2.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-text-primary">{log.userEmail}</span>
                      <Badge variant={log.action.includes('delete') ? 'danger' : log.action.includes('reject') ? 'danger' : log.action.includes('approve') ? 'success' : 'secondary'}>
                        {log.action}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-text-tertiary mt-0.5">
                      <span className="flex items-center gap-1">
                        <ReceiptIcon size={11} />
                        {log.meta?.amount ? `${formatCurrency(log.meta.amount)} · ` : ''}
                        {log.meta?.category ? `${log.meta.category} · ` : ''}
                        {log.meta?.personName || log.meta?.title || ''}
                      </span>
                      <span>{formatDate(log.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Account Danger Zone */}
      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-[15px] text-danger">Account Danger Zone</CardTitle>
          <CardDescription>
            Permanently delete your user account. Type DELETE below to confirm.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={deleteConfirm}
            onChange={e => setDeleteConfirm(e.target.value)}
            placeholder="Type DELETE to confirm"
            className="border-danger/40 focus:border-danger"
          />
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteAccount}
            disabled={deleteConfirm !== 'DELETE'}
            loading={deletingAcc}
          >
            <Trash2 size={14} className="mr-1.5" />
            Delete User Account
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
