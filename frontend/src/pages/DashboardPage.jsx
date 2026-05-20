// DashboardPage.jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { StatCard, Spinner, Badge, Card } from '../components/ui'
import { formatCurrency, formatDate, CATEGORY_COLORS } from '../utils/helpers'
import { AlertTriangle, Receipt } from 'lucide-react'
import { expensesApi } from '../utils/api'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const { projectId } = useParams()
  const { fetchProject, currentProject } = useProjects()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState(null)
  const [recentExpenses, setRecentExpenses] = useState([])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        await fetchProject(projectId)
        const [anRes, exRes] = await Promise.all([
          expensesApi.analytics(projectId),
          expensesApi.list({ projectId, limit: 5 }),
        ])
        setAnalytics(anRes.data)
        setRecentExpenses(exRes.data.expenses)
      } catch (err) { toast.error('Failed to load dashboard') }
      finally { setLoading(false) }
    }
    load()
  }, [projectId])

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:80 }}><Spinner size={28} /></div>
  if (!currentProject) return null

  const totalSpent = currentProject.totalSpent || 0
  const budget = currentProject.budget || 0
  const remaining = budget - totalSpent
  const budgetPct = budget > 0 ? Math.round((totalSpent / budget) * 100) : null
  const budgetStatus = !budget ? null : budgetPct >= 100 ? 'over' : budgetPct >= 85 ? 'warning' : 'ok'

  return (
    <div style={{ padding:'28px 32px', maxWidth:1100 }}>
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:'22px', fontWeight:700, letterSpacing:'-0.02em' }}>{currentProject.name}</h1>
        {currentProject.location && <p style={{ fontSize:'13px', color:'var(--text-tertiary)', marginTop:3 }}>📍 {currentProject.location}</p>}
      </div>

      {budgetStatus === 'over' && (
        <div style={{ background:'var(--red-bg)', border:'1px solid #f5c6c2', borderRadius:'var(--radius)', padding:'12px 16px', marginBottom:20, display:'flex', alignItems:'center', gap:10 }}>
          <AlertTriangle size={16} color="var(--red)" />
          <span style={{ fontSize:'14px', color:'var(--red)', fontWeight:500 }}>Over budget by {formatCurrency(Math.abs(remaining), currentProject.currency)}</span>
        </div>
      )}
      {budgetStatus === 'warning' && (
        <div style={{ background:'var(--amber-bg)', border:'1px solid #fcd9a0', borderRadius:'var(--radius)', padding:'12px 16px', marginBottom:20, display:'flex', alignItems:'center', gap:10 }}>
          <AlertTriangle size={16} color="var(--amber)" />
          <span style={{ fontSize:'14px', color:'var(--amber)', fontWeight:500 }}>{budgetPct}% of budget used — approaching limit</span>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:14, marginBottom:28 }}>
        <StatCard accent label="Total Spent" value={formatCurrency(totalSpent, currentProject.currency)} sub={budget > 0 ? `of ${formatCurrency(budget, currentProject.currency)} budget` : 'No budget set'} />
        {budget > 0 && <StatCard label="Remaining" value={formatCurrency(Math.max(0, remaining), currentProject.currency)} sub={`${100 - (budgetPct || 0)}% left`} />}
        <StatCard label="This Month" value={formatCurrency(analytics?.byMonth?.slice(-1)[0]?.total || 0, currentProject.currency)} sub="current month" />
        <StatCard label="Transactions" value={analytics?.byCategory?.reduce((s, c) => s + c.count, 0) || 0} sub="total entries" />
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:24 }}>
        <Card>
          <h3 style={{ fontSize:'14px', fontWeight:600, marginBottom:16 }}>By category</h3>
          {!analytics?.byCategory?.length ? <p style={{ fontSize:'13px', color:'var(--text-tertiary)' }}>No expenses yet</p> : (
            analytics.byCategory.map(c => {
              const pct = totalSpent > 0 ? (c.total / totalSpent) * 100 : 0
              const col = CATEGORY_COLORS[c._id] || { color:'var(--text-secondary)', bg:'var(--surface-2)' }
              return (
                <div key={c._id} style={{ marginBottom:10 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:'13px', fontWeight:500 }}>{c._id}</span>
                    <span style={{ fontSize:'13px', color:'var(--text-secondary)' }}>{formatCurrency(c.total, currentProject.currency)}</span>
                  </div>
                  <div style={{ height:6, background:'var(--surface-2)', borderRadius:10, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:col.color, borderRadius:10, transition:'width 0.5s' }} />
                  </div>
                </div>
              )
            })
          )}
        </Card>
        <Card>
          <h3 style={{ fontSize:'14px', fontWeight:600, marginBottom:16 }}>Top vendors</h3>
          {!analytics?.byVendor?.length ? <p style={{ fontSize:'13px', color:'var(--text-tertiary)' }}>No expenses yet</p> : (
            analytics.byVendor.slice(0, 5).map(v => (
              <div key={v._id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                <div>
                  <p style={{ fontSize:'13px', fontWeight:500 }}>{v._id}</p>
                  <p style={{ fontSize:'11px', color:'var(--text-tertiary)' }}>{v.count} payment{v.count !== 1 ? 's' : ''}</p>
                </div>
                <span style={{ fontSize:'13px', fontWeight:600 }}>{formatCurrency(v.total, currentProject.currency)}</span>
              </div>
            ))
          )}
        </Card>
      </div>

      <Card>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <h3 style={{ fontSize:'14px', fontWeight:600 }}>Recent expenses</h3>
          <button onClick={() => navigate(`/projects/${projectId}/expenses`)} style={{ fontSize:'13px', color:'var(--accent)', background:'none', border:'none', cursor:'pointer', fontWeight:500 }}>View all</button>
        </div>
        {recentExpenses.length === 0
          ? <p style={{ fontSize:'13px', color:'var(--text-tertiary)', textAlign:'center', padding:'16px 0' }}>No expenses yet.</p>
          : recentExpenses.map((e, i) => {
              const col = CATEGORY_COLORS[e.category] || { color:'var(--text-secondary)', bg:'var(--surface-2)' }
              return (
                <div key={e._id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:i < recentExpenses.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:36, height:36, borderRadius:'var(--radius-sm)', background:col.bg, display:'flex', alignItems:'center', justifyContent:'center' }}><Receipt size={15} color={col.color} /></div>
                    <div>
                      <p style={{ fontSize:'14px', fontWeight:500 }}>{e.personName}</p>
                      <p style={{ fontSize:'12px', color:'var(--text-tertiary)' }}>{formatDate(e.date)} · {e.paymentMode}</p>
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <p style={{ fontSize:'14px', fontWeight:600 }}>{formatCurrency(e.amount, currentProject.currency)}</p>
                    <Badge color={col.color} bg={col.bg}>{e.category}</Badge>
                  </div>
                </div>
              )
            })}
      </Card>
    </div>
  )
}
