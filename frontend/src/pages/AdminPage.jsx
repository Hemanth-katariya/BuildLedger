// frontend/src/pages/AdminPage.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { adminApi } from '@/utils/api'
import {
  Button, Badge, Spinner, StatCard,
  Card, CardContent,
  Tabs, TabsList, TabsTrigger, TabsContent,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Avatar, AvatarFallback, Input,
} from '@/components/ui'
import { ArrowLeft, Users, FolderOpen, Receipt, FileText, DollarSign, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── tiny helpers ────────────────────────────────────────────────────────────
const fmt = (n) => (n ?? 0).toLocaleString('en-IN')
const fmtMoney = (n) => '₹' + fmt(Math.round(n ?? 0))
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'
const fmtTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'

// ─── Overview tab ────────────────────────────────────────────────────────────
function Overview({ stats, loading }) {
  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <Spinner size={24} />
      <span className="ml-3 text-sm text-text-secondary">Loading stats…</span>
    </div>
  )
  if (!stats) return null
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 animate-fade-in">
      <StatCard label="Total users" value={fmt(stats.users)} icon={Users} />
      <StatCard label="Active projects" value={fmt(stats.projects)} icon={FolderOpen} />
      <StatCard label="Total expenses" value={fmt(stats.expenses)} icon={Receipt} />
      <StatCard label="Total documents" value={fmt(stats.documents)} icon={FileText} />
      <StatCard label="Total money tracked" value={fmtMoney(stats.totalExpenseAmount)} icon={DollarSign} accent />
    </div>
  )
}

// ─── Users tab ───────────────────────────────────────────────────────────────
function UsersTab() {
  const [users,   setUsers]   = useState([])
  const [total,   setTotal]   = useState(0)
  const [search,  setSearch]  = useState('')
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  const load = useCallback(async (q) => {
    setLoading(true); setError('')
    try {
      const res = await adminApi.users({ search: q, limit: 100 })
      setUsers(res.data.users)
      setTotal(res.data.total)
    } catch { setError('Failed to load users.') }
    finally  { setLoading(false) }
  }, [])

  useEffect(() => { load('') }, [load])

  const handleSearch = (e) => {
    setSearch(e.target.value)
    clearTimeout(window._ut)
    window._ut = setTimeout(() => load(e.target.value), 400)
  }

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">{total} users total</p>
        <input
          className="w-64 h-9 px-3 text-sm rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
          placeholder="Search by name or email…"
          value={search}
          onChange={handleSearch}
        />
      </div>

      {error && (
        <div className="px-4 py-3 bg-danger-light border border-danger/30 rounded-lg text-sm text-danger">
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="py-10 text-center text-sm text-text-secondary">Loading…</div>
        ) : users.length === 0 ? (
          <div className="py-10 text-center text-sm text-text-secondary">No users found.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map(u => (
                <TableRow key={u._id} className="hover:bg-surface-2 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-surface-2 text-text-secondary text-xs font-semibold">
                          {u.name?.[0]?.toUpperCase() ?? '?'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-text-primary">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-text-secondary">{u.email}</TableCell>
                  <TableCell>
                    {u.isAdmin
                      ? <Badge variant="warning">Admin</Badge>
                      : <Badge variant="secondary">User</Badge>
                    }
                  </TableCell>
                  <TableCell className="text-text-secondary">{fmtDate(u.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

// ─── Projects tab ─────────────────────────────────────────────────────────────
function ProjectsTab() {
  const [projects,  setProjects]  = useState([])
  const [total,     setTotal]     = useState(0)
  const [showDel,   setShowDel]   = useState(false)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')
  const [expanded,  setExpanded]  = useState(null)
  const [expenses,  setExpenses]  = useState({})
  const [loadingEx, setLoadingEx] = useState(null)

  const load = useCallback(async (incl) => {
    setLoading(true); setError('')
    try {
      const res = await adminApi.projects({ includeDeleted: incl ? 'true' : 'false', limit: 100 })
      setProjects(res.data.projects)
      setTotal(res.data.total)
    } catch { setError('Failed to load projects.') }
    finally  { setLoading(false) }
  }, [])

  useEffect(() => { load(showDel) }, [load, showDel])

  const toggleExpand = async (id) => {
    if (expanded === id) { setExpanded(null); return }
    setExpanded(id)
    if (expenses[id]) return
    setLoadingEx(id)
    try {
      const res = await adminApi.projectExpenses(id, { includeDeleted: 'true' })
      setExpenses(prev => ({ ...prev, [id]: res.data.expenses }))
    } catch { /* silently fail */ }
    finally { setLoadingEx(null) }
  }

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">{total} projects</p>
        <label className="flex items-center gap-2 text-sm cursor-pointer text-text-secondary">
          <input
            type="checkbox"
            checked={showDel}
            onChange={e => setShowDel(e.target.checked)}
            className="rounded border-border text-accent focus:ring-accent"
          />
          Show archived / deleted
        </label>
      </div>

      {error && (
        <div className="px-4 py-3 bg-danger-light border border-danger/30 rounded-lg text-sm text-danger">
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="py-10 text-center text-sm text-text-secondary">Loading…</div>
        ) : projects.length === 0 ? (
          <div className="py-10 text-center text-sm text-text-secondary">No projects found.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Expenses</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map(p => (
                <>
                  <TableRow
                    key={p._id}
                    className={cn(
                      'transition-colors cursor-pointer',
                      p.deletedAt ? 'bg-danger-light/50' : 'hover:bg-surface-2'
                    )}
                  >
                    <TableCell>
                      <span className="font-medium text-text-primary">{p.name}</span>
                      {p.location && (
                        <div className="text-[11px] text-text-secondary mt-0.5">{p.location}</div>
                      )}
                    </TableCell>
                    <TableCell>{p.members?.length ?? 0}</TableCell>
                    <TableCell className="font-medium">{fmtMoney(p.budget)}</TableCell>
                    <TableCell>
                      {p.deletedAt
                        ? <Badge variant="danger">Deleted</Badge>
                        : p.isArchived
                          ? <Badge variant="warning">Archived</Badge>
                          : <Badge variant="success">Active</Badge>
                      }
                    </TableCell>
                    <TableCell className="text-text-secondary">{fmtDate(p.createdAt)}</TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => toggleExpand(p._id)}
                      >
                        {loadingEx === p._id ? (
                          <Spinner size={12} className="mr-1" />
                        ) : expanded === p._id ? (
                          <ChevronUp size={12} className="mr-1" />
                        ) : (
                          <ChevronDown size={12} className="mr-1" />
                        )}
                        {expanded === p._id ? 'Hide' : 'View'}
                      </Button>
                    </TableCell>
                  </TableRow>
                  {expanded === p._id && (
                    <TableRow key={p._id + '-exp'}>
                      <TableCell colSpan={6} className="p-0 bg-surface-2">
                        <div className="px-6 py-4 pl-10">
                          {!expenses[p._id] ? (
                            <p className="text-xs text-text-secondary">Loading expenses…</p>
                          ) : expenses[p._id].length === 0 ? (
                            <p className="text-xs text-text-secondary">No expenses recorded.</p>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="text-xs">Date</TableHead>
                                  <TableHead className="text-xs">Person / Vendor</TableHead>
                                  <TableHead className="text-xs">Category</TableHead>
                                  <TableHead className="text-xs">Amount</TableHead>
                                  <TableHead className="text-xs">Added by</TableHead>
                                  <TableHead className="text-xs">Status</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {expenses[p._id].map(ex => (
                                  <TableRow
                                    key={ex._id}
                                    className={cn(ex.deletedAt && 'bg-danger-light/50')}
                                  >
                                    <TableCell className="text-xs">{fmtDate(ex.date)}</TableCell>
                                    <TableCell className="text-xs">{ex.personName}</TableCell>
                                    <TableCell className="text-xs">{ex.category}</TableCell>
                                    <TableCell className="text-xs font-medium">{fmtMoney(ex.amount)}</TableCell>
                                    <TableCell className="text-xs text-text-secondary">{ex.addedBy?.name ?? '—'}</TableCell>
                                    <TableCell>
                                      {ex.deletedAt
                                        ? <Badge variant="danger" className="text-[10px]">Deleted {fmtDate(ex.deletedAt)}</Badge>
                                        : <Badge variant="success" className="text-[10px]">Active</Badge>
                                      }
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

// ─── Audit log tab ───────────────────────────────────────────────────────────
function AuditTab() {
  const [logs,    setLogs]    = useState([])
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    adminApi.audit({ limit: 200 })
      .then(res => { setLogs(res.data.logs); setTotal(res.data.total) })
      .catch(() => setError('Failed to load audit log.'))
      .finally(() => setLoading(false))
  }, [])

  const actionVariant = (action) => {
    if (action.includes('delete')) return 'danger'
    if (action.includes('archive')) return 'warning'
    if (action.includes('admin')) return 'info'
    return 'secondary'
  }

  return (
    <div className="animate-fade-in space-y-4">
      <p className="text-sm text-text-secondary">{total} events recorded</p>

      {error && (
        <div className="px-4 py-3 bg-danger-light border border-danger/30 rounded-lg text-sm text-danger">
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="py-10 text-center text-sm text-text-secondary">Loading…</div>
        ) : logs.length === 0 ? (
          <div className="py-10 text-center text-sm text-text-secondary">
            No audit events yet. They appear when users delete expenses, documents, or archive projects.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map(log => (
                <TableRow key={log._id} className="hover:bg-surface-2 transition-colors">
                  <TableCell className="text-text-secondary whitespace-nowrap text-xs">
                    {fmtTime(log.createdAt)}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-sm">{log.userEmail}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={actionVariant(log.action)}>{log.action}</Badge>
                  </TableCell>
                  <TableCell className="text-text-secondary max-w-[260px]">
                    {log.meta ? (
                      <span className="font-mono text-[11px]">
                        {log.meta.amount    ? `₹${fmt(log.meta.amount)} · ` : ''}
                        {log.meta.category  ? `${log.meta.category} · ` : ''}
                        {log.meta.personName ? log.meta.personName : ''}
                        {log.meta.title     ? log.meta.title : ''}
                      </span>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="text-text-secondary text-xs">{log.ip || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

// ─── Main AdminPage ───────────────────────────────────────────────────────────
export default function AdminPage() {
  const { user }    = useAuth()
  const navigate    = useNavigate()
  const [stats, setStats]   = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)

  // Redirect non-admins immediately
  useEffect(() => {
    if (user && !user.isAdmin) navigate('/', { replace: true })
  }, [user, navigate])

  useEffect(() => {
    if (!user?.isAdmin) return
    adminApi.stats()
      .then(res => setStats(res.data.stats))
      .catch(() => {})
      .finally(() => setStatsLoading(false))
  }, [user])

  if (!user?.isAdmin) return null

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1100px] mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-7 animate-fade-in">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-text-primary">Admin Dashboard</h1>
            <p className="text-sm text-text-secondary mt-1">Logged in as {user.email}</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/projects')}>
            <ArrowLeft size={14} className="mr-2" />
            Back to app
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Overview stats={stats} loading={statsLoading} />
          </TabsContent>
          <TabsContent value="users">
            <UsersTab />
          </TabsContent>
          <TabsContent value="projects">
            <ProjectsTab />
          </TabsContent>
          <TabsContent value="audit">
            <AuditTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}