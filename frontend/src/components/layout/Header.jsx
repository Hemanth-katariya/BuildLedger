import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useProjects } from '@/context/ProjectContext'
import { Bell, Search, Menu, LogOut, Settings, Receipt, FileText, Loader2, CheckCheck } from 'lucide-react'
import {
  Avatar, AvatarFallback,
  Button,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui'
import SignOutConfirmModal from '@/components/auth/SignOutConfirmModal'
import { expensesApi, documentsApi, notificationsApi } from '@/utils/api'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

const NOTIF_POLL_MS = 30000

function QuickSearch({ projectId }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState({ expenses: [], documents: [] })
  const debounceRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const runSearch = useCallback(async (q) => {
    if (!projectId || !q.trim()) {
      setResults({ expenses: [], documents: [] })
      return
    }
    setLoading(true)
    try {
      const [exRes, docRes] = await Promise.allSettled([
        expensesApi.list({ projectId, search: q, limit: 5 }),
        documentsApi.list({ projectId, search: q, limit: 5 }),
      ])
      setResults({
        expenses: exRes.status === 'fulfilled' ? exRes.value.data.expenses : [],
        documents: docRes.status === 'fulfilled' ? docRes.value.data.documents : [],
      })
    } finally {
      setLoading(false)
    }
  }, [projectId])

  const handleChange = (e) => {
    const value = e.target.value
    setQuery(value)
    setOpen(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => runSearch(value), 300)
  }

  const goToExpenses = () => {
    setOpen(false)
    navigate(`/projects/${projectId}/expenses?search=${encodeURIComponent(query)}`)
  }
  const goToDocuments = () => {
    setOpen(false)
    navigate(`/projects/${projectId}/documents?search=${encodeURIComponent(query)}`)
  }

  const hasResults = results.expenses.length > 0 || results.documents.length > 0
  const currency = 'INR'

  if (!projectId) return null

  return (
    <div ref={containerRef} className="relative hidden md:flex">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
      <input
        type="text"
        placeholder="Search expenses, documents…"
        value={query}
        onChange={handleChange}
        onFocus={() => query && setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && query.trim()) goToExpenses() }}
        className="w-64 h-9 pl-9 pr-4 rounded-full border border-border bg-background text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all duration-200"
      />
      {open && query.trim() && (
        <div className="absolute top-full mt-2 left-0 w-[340px] bg-surface border border-border rounded-xl shadow-lg z-50 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-6 text-text-tertiary text-sm gap-2">
              <Loader2 size={14} className="animate-spin" /> Searching…
            </div>
          ) : !hasResults ? (
            <div className="py-6 text-center text-sm text-text-tertiary">No matches for "{query}"</div>
          ) : (
            <div className="max-h-[360px] overflow-y-auto">
              {results.expenses.length > 0 && (
                <div className="py-1.5">
                  <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">Expenses</p>
                  {results.expenses.map((e) => (
                    <button
                      key={e._id}
                      onClick={goToExpenses}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left bg-transparent border-none cursor-pointer hover:bg-surface-2 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Receipt size={14} className="text-accent shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm text-text-primary truncate">{e.personName}</p>
                          <p className="text-[11px] text-text-tertiary">{formatDate(e.date)}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-text-primary shrink-0">{formatCurrency(e.amount, currency)}</span>
                    </button>
                  ))}
                </div>
              )}
              {results.documents.length > 0 && (
                <div className="py-1.5 border-t border-border">
                  <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">Documents</p>
                  {results.documents.map((d) => (
                    <button
                      key={d._id}
                      onClick={goToDocuments}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left bg-transparent border-none cursor-pointer hover:bg-surface-2 transition-colors"
                    >
                      <FileText size={14} className="text-accent shrink-0" />
                      <p className="text-sm text-text-primary truncate">{d.title}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function NotificationBell() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await notificationsApi.list({ limit: 15 })
      setNotifications(res.data.notifications)
      setUnreadCount(res.data.unreadCount)
    } catch {
      // Non-critical — fail silently, bell just shows stale/no data
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(load, NOTIF_POLL_MS)
    return () => clearInterval(interval)
  }, [load])

  const handleOpenNotification = async (n) => {
    if (!n.read) {
      setNotifications((prev) => prev.map((x) => x._id === n._id ? { ...x, read: true } : x))
      setUnreadCount((c) => Math.max(0, c - 1))
      notificationsApi.markRead(n._id).catch(() => {})
    }
    if (n.link) navigate(n.link)
  }

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((x) => ({ ...x, read: true })))
    setUnreadCount(0)
    try { await notificationsApi.markAllRead() } catch {}
  }

  return (
    <DropdownMenu onOpenChange={(isOpen) => { if (isOpen) load() }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-text-secondary">
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[9px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
          <span className="text-sm font-semibold text-text-primary">Notifications</span>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1 text-xs text-accent hover:text-accent-dark bg-transparent border-none cursor-pointer"
            >
              <CheckCheck size={12} /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {loading && notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-text-tertiary">Loading…</div>
          ) : notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-text-tertiary">You're all caught up.</div>
          ) : (
            notifications.map((n) => (
              <button
                key={n._id}
                onClick={() => handleOpenNotification(n)}
                className={cn(
                  'w-full text-left px-3.5 py-3 border-b border-border last:border-0 bg-transparent border-x-0 border-t-0 cursor-pointer hover:bg-surface-2 transition-colors',
                  !n.read && 'bg-accent/5'
                )}
              >
                <div className="flex items-start gap-2">
                  {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />}
                  <div className={cn('min-w-0', n.read && 'pl-3.5')}>
                    <p className="text-[13px] text-text-primary leading-snug">{n.message}</p>
                    <p className="text-[11px] text-text-tertiary mt-0.5">{formatDate(n.createdAt)}</p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function Header({ projectId }) {
  const { user, logout } = useAuth()
  const { currentProject } = useProjects()
  const navigate = useNavigate()
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  return (
    <header className="sticky top-0 z-10 h-16 bg-surface/80 backdrop-blur-md border-b border-border flex items-center justify-between px-6">
      {/* Left */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="md:hidden text-text-secondary">
          <Menu size={20} />
        </Button>
        {currentProject && (
          <span className="text-[15px] font-semibold text-text-primary">
            {currentProject.name}
          </span>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-5">
        <QuickSearch projectId={projectId} />

        <NotificationBell />

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 cursor-pointer bg-transparent border-none outline-none">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-accent/15 text-accent text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-text-primary hidden sm:inline">
                {user?.name?.split(' ')[0]}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-sm font-medium">{user?.name}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => navigate(`/projects/${projectId}/settings`)}
              className="cursor-pointer"
            >
              <Settings size={14} className="mr-2 text-accent" />
              Project & Security Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setConfirmSignOut(true)}
              className="text-danger focus:text-danger cursor-pointer"
            >
              <LogOut size={14} className="mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SignOutConfirmModal
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => { logout(); navigate('/login') }}
      />
    </header>
  )
}
