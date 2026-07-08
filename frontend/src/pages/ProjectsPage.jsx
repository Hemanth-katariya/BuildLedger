import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { useAuth } from '@/context/AuthContext'
import {
  Button, Input, Spinner, Empty, SelectField,
  Card, CardContent,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
  Avatar, AvatarFallback,
  Progress,
} from '@/components/ui'
import { Plus, LogIn, HardHat, Users, LogOut, FolderPlus, MapPin } from 'lucide-react'
import { formatCurrency } from '@/utils/helpers'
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

  const getBudgetColor = (spent, budget) => {
    const pct = spent / budget
    if (pct >= 0.9) return 'bg-danger'
    if (pct >= 0.7) return 'bg-warning'
    return 'bg-accent'
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="bg-surface/80 backdrop-blur-md border-b border-border sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center shadow-sm">
              <HardHat size={17} className="text-white" />
            </div>
            <span className="font-bold text-[15px] text-text-primary">BuildLedger</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-text-secondary hidden sm:inline">Hi, {user?.name?.split(' ')[0]}</span>
            <Avatar className="h-8 w-8">
              <AvatarFallback name={user?.name} className="text-xs" />
            </Avatar>
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="flex items-center gap-1.5 text-sm text-text-tertiary hover:text-danger transition-colors bg-transparent border-none cursor-pointer"
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Your projects</h1>
            <p className="text-sm text-text-secondary mt-1">Select a project or start a new one</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowJoin(true)}>
              <LogIn size={15} /> Join project
            </Button>
            <Button onClick={() => setShowCreate(true)}>
              <Plus size={15} /> New project
            </Button>
          </div>
        </div>

        {loadingProjects ? (
          <div className="flex justify-center py-20">
            <Spinner size={28} />
          </div>
        ) : projects.length === 0 ? (
          <Empty
            icon={FolderPlus}
            title="No projects yet"
            subtitle="Create your first construction project to start tracking expenses."
            action={<Button onClick={() => setShowCreate(true)}><Plus size={15} /> Create first project</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map(p => {
              const pct = p.budget > 0 ? Math.min(100, Math.round((p.totalSpent / p.budget) * 100)) : 0
              return (
                <Card
                  key={p._id}
                  hover
                  className="cursor-pointer"
                  onClick={() => { setCurrentProject(p); navigate(`/projects/${p._id}/dashboard`) }}
                >
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <h2 className="text-[15px] font-semibold text-text-primary truncate">{p.name}</h2>
                        {p.location && (
                          <p className="text-xs text-text-tertiary mt-0.5 flex items-center gap-1">
                            <MapPin size={10} /> {p.location}
                          </p>
                        )}
                      </div>
                      <div className="flex -space-x-2 ml-3 shrink-0">
                        {p.members?.slice(0, 3).map((m) => (
                          <Avatar key={m._id} size="sm" className="ring-2 ring-surface">
                            <AvatarFallback name={m.user?.name} className="text-[9px]" />
                          </Avatar>
                        ))}
                      </div>
                    </div>

                    {/* Budget bar */}
                    {p.budget > 0 && (
                      <div className="mb-4">
                        <div className="flex justify-between text-xs text-text-tertiary mb-1.5">
                          <span>Budget used</span>
                          <span>{pct}%</span>
                        </div>
                        <Progress
                          value={pct}
                          className="h-1.5"
                          indicatorClassName={getBudgetColor(p.totalSpent, p.budget)}
                        />
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] text-text-tertiary mb-0.5">Total spent</p>
                        <p className="text-base font-semibold text-text-primary">{formatCurrency(p.totalSpent, p.currency)}</p>
                      </div>
                      <p className="text-xs text-text-tertiary flex items-center gap-1">
                        <Users size={11} /> {p.members?.length} member{p.members?.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create new project</DialogTitle>
            <DialogDescription>Set up your construction project details</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <Input label="Project name *" placeholder="My house construction" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            <Input label="Location" placeholder="Korba, CG" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
            <Input label="Description" placeholder="Optional notes" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Budget (optional)" type="number" placeholder="5000000" value={form.budget} onChange={e => setForm(p => ({ ...p, budget: e.target.value }))} min="0" />
              <SelectField label="Currency" value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}>
                <option value="INR">INR ₹</option>
                <option value="USD">USD $</option>
                <option value="EUR">EUR €</option>
              </SelectField>
            </div>
            <DialogFooter>
              <Button variant="ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" loading={saving}>Create project</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Join Dialog */}
      <Dialog open={showJoin} onOpenChange={setShowJoin}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Join a project</DialogTitle>
            <DialogDescription>Ask the project owner for an 8-character invite code.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJoin} className="space-y-4 mt-2">
            <Input
              label="Invite code"
              placeholder="e.g. AB12CD34"
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value.toUpperCase())}
              maxLength={8}
              required
              className="font-mono text-center tracking-widest text-lg"
            />
            <DialogFooter>
              <Button variant="ghost" type="button" onClick={() => setShowJoin(false)}>Cancel</Button>
              <Button type="submit" loading={saving}>Join</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
