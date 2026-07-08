import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { authApi } from '@/utils/api'
import {
  User, Lock, AlertTriangle, CheckCircle2, Shield,
  Mail, KeyRound, Trash2, X, Eye, EyeOff
} from 'lucide-react'
import { Button, Input } from '@/components/ui'
import toast from 'react-hot-toast'

export default function UserProfileModal({ isOpen, onClose }) {
  const { user, updateUser, deleteAccount } = useAuth()
  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'security' | 'danger'

  // Profile form state
  const [name, setName] = useState(user?.name || '')
  const [savingProfile, setSavingProfile] = useState(false)

  // Password state
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)

  // Delete state
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!isOpen) return null

  const handleUpdateProfile = async e => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Name cannot be empty')
    setSavingProfile(true)
    try {
      const res = await authApi.updateMe({ name: name.trim() })
      updateUser(res.data.user)
      toast.success('Profile updated successfully')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async e => {
    e.preventDefault()
    if (pwdForm.newPassword.length < 6) {
      return toast.error('New password must be at least 6 characters')
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return toast.error('New passwords do not match')
    }
    setSavingPwd(true)
    try {
      await authApi.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      })
      toast.success('Password changed successfully')
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally {
      setSavingPwd(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      return toast.error('Please type DELETE to confirm')
    }
    setDeleting(true)
    try {
      await deleteAccount()
      toast.success('Account deleted successfully')
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete account')
      setDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-surface border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-surface-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Account & Profile Settings</h2>
              <p className="text-xs text-text-tertiary">Manage your personal details, security, and account status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-text-tertiary hover:text-white hover:bg-white/5 transition-colors bg-transparent border-none cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-background/50 px-6">
          {[
            { id: 'profile', label: 'General Profile', icon: User },
            { id: 'security', label: 'Security & Password', icon: KeyRound },
            { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all bg-transparent cursor-pointer ${
                activeTab === tab.id
                  ? 'border-accent text-white font-semibold'
                  : 'border-transparent text-text-secondary hover:text-white'
              }`}
            >
              <tab.icon size={16} className={activeTab === tab.id ? 'text-accent' : 'text-text-tertiary'} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          {/* TAB 1: GENERAL PROFILE */}
          {activeTab === 'profile' && (
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-2 border border-white/5">
                <div className="w-14 h-14 rounded-full bg-accent text-black font-extrabold text-xl flex items-center justify-center shadow-glow">
                  {user?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="text-base font-bold text-white">{user?.name}</p>
                  <p className="text-xs text-text-secondary font-mono">{user?.email}</p>
                  <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-accent/15 text-accent border border-accent/30">
                    {user?.isAdmin ? 'System Administrator' : 'Builder / Project Owner'}
                  </span>
                </div>
              </div>

              <Input
                label="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter your display name"
                required
              />

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Registered Email Address</label>
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-background border border-white/5 text-text-secondary text-sm">
                  <Mail size={16} className="text-text-tertiary" />
                  <span>{user?.email}</span>
                  <span className="ml-auto text-xs text-text-tertiary font-mono">Cannot be changed</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" loading={savingProfile} className="bg-accent hover:bg-accent-dark text-black font-bold px-6">
                  Save Profile Changes
                </Button>
              </div>
            </form>
          )}

          {/* TAB 2: SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className="space-y-5">
              <div className="p-4 rounded-xl bg-surface-2 border border-white/5 space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Shield size={16} className="text-accent" />
                  <span>Password Policy</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Choose a strong password with at least 6 characters to keep your construction project audit ledger safe.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-text-primary">Current Password</label>
                <div className="relative flex items-center">
                  <Lock size={16} className="absolute left-3.5 text-text-tertiary pointer-events-none" />
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={pwdForm.currentPassword}
                    onChange={e => setPwdForm(f => ({ ...f, currentPassword: e.target.value }))}
                    required
                    placeholder="Enter current password"
                    className="flex h-11 w-full rounded-xl border border-border bg-surface pl-11 pr-11 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3.5 text-text-tertiary hover:text-white bg-transparent border-none cursor-pointer"
                  >
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-text-primary">New Password</label>
                <div className="relative flex items-center">
                  <Lock size={16} className="absolute left-3.5 text-text-tertiary pointer-events-none" />
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={pwdForm.newPassword}
                    onChange={e => setPwdForm(f => ({ ...f, newPassword: e.target.value }))}
                    required
                    placeholder="At least 6 characters"
                    className="flex h-11 w-full rounded-xl border border-border bg-surface pl-11 pr-11 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3.5 text-text-tertiary hover:text-white bg-transparent border-none cursor-pointer"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-text-primary">Confirm New Password</label>
                <div className="relative flex items-center">
                  <Lock size={16} className="absolute left-3.5 text-text-tertiary pointer-events-none" />
                  <input
                    type="password"
                    value={pwdForm.confirmPassword}
                    onChange={e => setPwdForm(f => ({ ...f, confirmPassword: e.target.value }))}
                    required
                    placeholder="Re-type new password"
                    className="flex h-11 w-full rounded-xl border border-border bg-surface pl-11 pr-4 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" loading={savingPwd} className="bg-accent hover:bg-accent-dark text-black font-bold px-6">
                  Update Password
                </Button>
              </div>
            </form>
          )}

          {/* TAB 3: DANGER ZONE */}
          {activeTab === 'danger' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-danger">
                  <AlertTriangle size={18} />
                  <span>Permanent Account Deletion</span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Deleting your BuildLedger account is irreversible. You will lose access to all construction projects where you are the sole owner, along with your logged receipts and audit trail.
                </p>
              </div>

              {/* Step 1 Confirmation */}
              <label className="flex items-start gap-3 p-3 rounded-xl bg-surface-2 border border-white/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={e => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border text-danger focus:ring-danger accent-danger"
                />
                <span className="text-xs text-text-secondary">
                  <strong className="text-white">Step 1:</strong> I acknowledge that deleting my account is permanent and cannot be undone.
                </span>
              </label>

              {/* Step 2 Confirmation */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-text-primary">
                  <strong className="text-white">Step 2:</strong> Please type <span className="font-mono text-danger font-bold">DELETE</span> below to verify
                </label>
                <Input
                  placeholder="DELETE"
                  value={deleteConfirm}
                  onChange={e => setDeleteConfirm(e.target.value)}
                  disabled={!acknowledged}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button variant="outline" onClick={onClose} className="border-white/10 hover:bg-white/5">
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteAccount}
                  loading={deleting}
                  disabled={!acknowledged || deleteConfirm !== 'DELETE'}
                  className="bg-danger hover:bg-danger/80 text-white font-bold px-6"
                >
                  <Trash2 size={16} className="mr-2" />
                  Permanently Delete My Account
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
