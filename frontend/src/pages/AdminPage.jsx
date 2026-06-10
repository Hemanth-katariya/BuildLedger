// frontend/src/pages/AdminPage.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminApi } from '../utils/api'

// ─── tiny helpers ────────────────────────────────────────────────────────────
const fmt = (n) => (n ?? 0).toLocaleString('en-IN')
const fmtMoney = (n) => '₹' + fmt(Math.round(n ?? 0))
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'
const fmtTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'

// ─── styles ──────────────────────────────────────────────────────────────────
const S = {
  page:    { minHeight:'100vh', background:'var(--bg, #f9f9f8)', padding:'32px 24px' },
  wrap:    { maxWidth:1100, margin:'0 auto' },
  hdr:     { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 },
  title:   { fontSize:22, fontWeight:600, letterSpacing:'-0.02em', color:'var(--color-text-primary)' },
  sub:     { fontSize:13, color:'var(--color-text-secondary)', marginTop:3 },
  backBtn: { display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:8, border:'1px solid var(--color-border-secondary)', background:'transparent', fontSize:13, cursor:'pointer', color:'var(--color-text-primary)' },
  tabs:    { display:'flex', gap:4, marginBottom:24, background:'var(--color-background-secondary)', padding:4, borderRadius:10, width:'fit-content' },
  tab:     { padding:'7px 18px', borderRadius:7, border:'none', fontSize:13, fontWeight:500, cursor:'pointer', transition:'all .15s' },
  tabOn:   { background:'var(--color-background-primary)', color:'var(--color-text-primary)', boxShadow:'0 1px 3px rgba(0,0,0,.08)' },
  tabOff:  { background:'transparent', color:'var(--color-text-secondary)' },
  grid:    { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:14, marginBottom:28 },
  card:    { background:'var(--color-background-primary)', border:'1px solid var(--color-border-tertiary)', borderRadius:12, padding:'18px 20px' },
  cardN:   { fontSize:28, fontWeight:600, letterSpacing:'-0.03em', color:'var(--color-text-primary)' },
  cardL:   { fontSize:12, color:'var(--color-text-secondary)', marginTop:4 },
  table:   { width:'100%', borderCollapse:'collapse', fontSize:13 },
  th:      { textAlign:'left', padding:'10px 14px', fontWeight:500, fontSize:12, color:'var(--color-text-secondary)', borderBottom:'1px solid var(--color-border-tertiary)', background:'var(--color-background-secondary)' },
  td:      { padding:'10px 14px', borderBottom:'1px solid var(--color-border-tertiary)', color:'var(--color-text-primary)', verticalAlign:'middle' },
  tWrap:   { background:'var(--color-background-primary)', border:'1px solid var(--color-border-tertiary)', borderRadius:12, overflow:'hidden' },
  badge:   { display:'inline-block', padding:'2px 8px', borderRadius:99, fontSize:11, fontWeight:500 },
  search:  { padding:'8px 12px', borderRadius:8, border:'1px solid var(--color-border-secondary)', fontSize:13, background:'var(--color-background-primary)', color:'var(--color-text-primary)', width:260, outline:'none' },
  empty:   { padding:40, textAlign:'center', color:'var(--color-text-secondary)', fontSize:13 },
  err:     { padding:'12px 16px', background:'#FEF2F2', border:'1px solid #FECACA', borderRadius:8, color:'#991B1B', fontSize:13, marginBottom:16 },
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, color = 'var(--color-text-primary)' }) {
  return (
    <div style={S.card}>
      <div style={{ ...S.cardN, color }}>{value}</div>
      <div style={S.cardL}>{label}</div>
    </div>
  )
}

// ─── Overview tab ────────────────────────────────────────────────────────────
function Overview({ stats, loading }) {
  if (loading) return <p style={{ color:'var(--color-text-secondary)', fontSize:13 }}>Loading stats…</p>
  if (!stats)  return null
  return (
    <div style={S.grid}>
      <StatCard label="Total users"           value={fmt(stats.users)} />
      <StatCard label="Active projects"        value={fmt(stats.projects)} />
      <StatCard label="Total expenses"         value={fmt(stats.expenses)} />
      <StatCard label="Total documents"        value={fmt(stats.documents)} />
      <StatCard label="Total money tracked"    value={fmtMoney(stats.totalExpenseAmount)} color="#1D9E75" />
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
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
        <p style={{ fontSize:13, color:'var(--color-text-secondary)' }}>{total} users total</p>
        <input style={S.search} placeholder="Search by name or email…" value={search} onChange={handleSearch} />
      </div>
      {error && <div style={S.err}>{error}</div>}
      <div style={S.tWrap}>
        {loading ? (
          <p style={S.empty}>Loading…</p>
        ) : users.length === 0 ? (
          <p style={S.empty}>No users found.</p>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Name</th>
                <th style={S.th}>Email</th>
                <th style={S.th}>Role</th>
                <th style={S.th}>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id} style={{ transition:'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background='var(--color-background-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <td style={S.td}>
                    <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                      <div style={{ width:30, height:30, borderRadius:'50%', background:'var(--color-background-secondary)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:600, flexShrink:0 }}>
                        {u.name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span style={{ fontWeight:500 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ ...S.td, color:'var(--color-text-secondary)' }}>{u.email}</td>
                  <td style={S.td}>
                    {u.isAdmin
                      ? <span style={{ ...S.badge, background:'#FEF3C7', color:'#92400E' }}>Admin</span>
                      : <span style={{ ...S.badge, background:'var(--color-background-secondary)', color:'var(--color-text-secondary)' }}>User</span>
                    }
                  </td>
                  <td style={{ ...S.td, color:'var(--color-text-secondary)' }}>{fmtDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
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
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
        <p style={{ fontSize:13, color:'var(--color-text-secondary)' }}>{total} projects</p>
        <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, cursor:'pointer', color:'var(--color-text-secondary)' }}>
          <input type="checkbox" checked={showDel} onChange={e => setShowDel(e.target.checked)} />
          Show archived / deleted
        </label>
      </div>
      {error && <div style={S.err}>{error}</div>}
      <div style={S.tWrap}>
        {loading ? (
          <p style={S.empty}>Loading…</p>
        ) : projects.length === 0 ? (
          <p style={S.empty}>No projects found.</p>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Project</th>
                <th style={S.th}>Members</th>
                <th style={S.th}>Budget</th>
                <th style={S.th}>Status</th>
                <th style={S.th}>Created</th>
                <th style={S.th}>Expenses</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => (
                <>
                  <tr key={p._id}
                    style={{ background: p.deletedAt ? '#FEF2F2' : 'transparent', transition:'background .1s', cursor:'pointer' }}
                    onMouseEnter={e => !p.deletedAt && (e.currentTarget.style.background='var(--color-background-secondary)')}
                    onMouseLeave={e => !p.deletedAt && (e.currentTarget.style.background='transparent')}>
                    <td style={S.td}>
                      <span style={{ fontWeight:500 }}>{p.name}</span>
                      {p.location && <div style={{ fontSize:11, color:'var(--color-text-secondary)', marginTop:2 }}>{p.location}</div>}
                    </td>
                    <td style={S.td}>{p.members?.length ?? 0}</td>
                    <td style={S.td}>{fmtMoney(p.budget)}</td>
                    <td style={S.td}>
                      {p.deletedAt
                        ? <span style={{ ...S.badge, background:'#FEE2E2', color:'#991B1B' }}>Deleted</span>
                        : p.isArchived
                          ? <span style={{ ...S.badge, background:'#FEF3C7', color:'#92400E' }}>Archived</span>
                          : <span style={{ ...S.badge, background:'#D1FAE5', color:'#065F46' }}>Active</span>
                      }
                    </td>
                    <td style={{ ...S.td, color:'var(--color-text-secondary)' }}>{fmtDate(p.createdAt)}</td>
                    <td style={S.td}>
                      <button onClick={() => toggleExpand(p._id)}
                        style={{ padding:'4px 10px', borderRadius:6, border:'1px solid var(--color-border-secondary)', background:'transparent', fontSize:12, cursor:'pointer', color:'var(--color-text-secondary)' }}>
                        {loadingEx === p._id ? '…' : expanded === p._id ? 'Hide' : 'View'}
                      </button>
                    </td>
                  </tr>
                  {expanded === p._id && (
                    <tr key={p._id + '-exp'}>
                      <td colSpan={6} style={{ padding:'0 0 0 32px', background:'var(--color-background-secondary)' }}>
                        <div style={{ padding:'12px 14px' }}>
                          {!expenses[p._id] ? (
                            <p style={{ fontSize:12, color:'var(--color-text-secondary)' }}>Loading expenses…</p>
                          ) : expenses[p._id].length === 0 ? (
                            <p style={{ fontSize:12, color:'var(--color-text-secondary)' }}>No expenses recorded.</p>
                          ) : (
                            <table style={{ ...S.table, fontSize:12 }}>
                              <thead>
                                <tr>
                                  <th style={S.th}>Date</th>
                                  <th style={S.th}>Person / Vendor</th>
                                  <th style={S.th}>Category</th>
                                  <th style={S.th}>Amount</th>
                                  <th style={S.th}>Added by</th>
                                  <th style={S.th}>Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {expenses[p._id].map(ex => (
                                  <tr key={ex._id} style={{ background: ex.deletedAt ? '#FEF2F2' : 'transparent' }}>
                                    <td style={S.td}>{fmtDate(ex.date)}</td>
                                    <td style={S.td}>{ex.personName}</td>
                                    <td style={S.td}>{ex.category}</td>
                                    <td style={{ ...S.td, fontWeight:500 }}>{fmtMoney(ex.amount)}</td>
                                    <td style={{ ...S.td, color:'var(--color-text-secondary)' }}>{ex.addedBy?.name ?? '—'}</td>
                                    <td style={S.td}>
                                      {ex.deletedAt
                                        ? <span style={{ ...S.badge, background:'#FEE2E2', color:'#991B1B' }}>Deleted {fmtDate(ex.deletedAt)}</span>
                                        : <span style={{ ...S.badge, background:'#D1FAE5', color:'#065F46' }}>Active</span>
                                      }
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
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

  const actionColor = (action) => {
    if (action.includes('delete')) return { background:'#FEE2E2', color:'#991B1B' }
    if (action.includes('archive')) return { background:'#FEF3C7', color:'#92400E' }
    if (action.includes('admin'))   return { background:'#EDE9FE', color:'#5B21B6' }
    return { background:'var(--color-background-secondary)', color:'var(--color-text-secondary)' }
  }

  return (
    <div>
      <p style={{ fontSize:13, color:'var(--color-text-secondary)', marginBottom:14 }}>{total} events recorded</p>
      {error && <div style={S.err}>{error}</div>}
      <div style={S.tWrap}>
        {loading ? (
          <p style={S.empty}>Loading…</p>
        ) : logs.length === 0 ? (
          <p style={S.empty}>No audit events yet. They appear when users delete expenses, documents, or archive projects.</p>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Time</th>
                <th style={S.th}>User</th>
                <th style={S.th}>Action</th>
                <th style={S.th}>Details</th>
                <th style={S.th}>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log._id}
                  onMouseEnter={e => e.currentTarget.style.background='var(--color-background-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}
                  style={{ transition:'background .1s' }}>
                  <td style={{ ...S.td, color:'var(--color-text-secondary)', whiteSpace:'nowrap' }}>{fmtTime(log.createdAt)}</td>
                  <td style={S.td}>
                    <div style={{ fontWeight:500 }}>{log.userEmail}</div>
                  </td>
                  <td style={S.td}>
                    <span style={{ ...S.badge, ...actionColor(log.action) }}>{log.action}</span>
                  </td>
                  <td style={{ ...S.td, color:'var(--color-text-secondary)', maxWidth:260 }}>
                    {log.meta ? (
                      <span style={{ fontFamily:'monospace', fontSize:11 }}>
                        {log.meta.amount    ? `₹${fmt(log.meta.amount)} · ` : ''}
                        {log.meta.category  ? `${log.meta.category} · ` : ''}
                        {log.meta.personName ? log.meta.personName : ''}
                        {log.meta.title     ? log.meta.title : ''}
                      </span>
                    ) : '—'}
                  </td>
                  <td style={{ ...S.td, color:'var(--color-text-secondary)', fontSize:12 }}>{log.ip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ─── Main AdminPage ───────────────────────────────────────────────────────────
export default function AdminPage() {
  const { user }    = useAuth()
  const navigate    = useNavigate()
  const [tab, setTab]       = useState('overview')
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

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'users',    label: 'Users'    },
    { id: 'projects', label: 'Projects' },
    { id: 'audit',    label: 'Audit Log'},
  ]

  return (
    <div style={S.page}>
      <div style={S.wrap}>

        {/* Header */}
        <div style={S.hdr}>
          <div>
            <h1 style={S.title}>Admin Dashboard</h1>
            <p style={S.sub}>Logged in as {user.email}</p>
          </div>
          <button style={S.backBtn} onClick={() => navigate('/projects')}>
            ← Back to app
          </button>
        </div>

        {/* Tabs */}
        <div style={S.tabs}>
          {TABS.map(t => (
            <button key={t.id} style={{ ...S.tab, ...(tab === t.id ? S.tabOn : S.tabOff) }}
              onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'overview' && <Overview stats={stats} loading={statsLoading} />}
        {tab === 'users'    && <UsersTab />}
        {tab === 'projects' && <ProjectsTab />}
        {tab === 'audit'    && <AuditTab />}

      </div>
    </div>
  )
}