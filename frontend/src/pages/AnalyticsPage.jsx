import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { Spinner, Card } from '../components/ui'
import { formatCurrency, CHART_COLORS } from '../utils/helpers'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { expensesApi } from '../utils/api'
import toast from 'react-hot-toast'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function AnalyticsPage() {
  const { projectId } = useParams()
  const { currentProject } = useProjects()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  useEffect(() => {
    expensesApi.analytics(projectId)
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [projectId])

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={28} /></div>

  const currency = currentProject?.currency || 'INR'
  const pieData = data?.byCategory?.map(c => ({ name: c._id, value: c.total })) || []
  const barData = data?.byMonth?.map(m => ({ name: `${MONTHS[m._id.month - 1]} ${m._id.year}`, amount: m.total })) || []
  const total = pieData.reduce((s, c) => s + c.value, 0)

  if (total === 0) return (
    <div style={{ padding: '28px 32px' }}>
      <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: 24 }}>Analytics</h1>
      <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-tertiary)' }}>
        <p style={{ fontSize: 40, marginBottom: 12 }}>📊</p>
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>No data yet</p>
        <p style={{ fontSize: '13px' }}>Add expenses to see charts here</p>
      </div>
    </div>
  )

  return (
    <div style={{ padding: '28px 32px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Analytics</h1>
        <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: 3 }}>Visualize your spending patterns</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Category pie */}
          <Card>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 20 }}>Spending by category</h3>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              <ResponsiveContainer width={200} height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={v => formatCurrency(v, currency)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1 }}>
                {pieData.map((c, i) => (
                  <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
                      <span style={{ fontSize: '13px' }}>{c.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '13px', fontWeight: 600 }}>{formatCurrency(c.value, currency)}</p>
                      <p style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{Math.round((c.value / total) * 100)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Top vendors bar */}
          <Card>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 20 }}>Top vendors</h3>
            {!data?.byVendor?.length
              ? <p style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>No data</p>
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.byVendor.slice(0, 6).map(v => ({ name: v._id.length > 12 ? v._id.slice(0, 12) + '…' : v._id, amount: v.total }))} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-primary)' }} width={90} />
                    <Tooltip formatter={v => formatCurrency(v, currency)} />
                    <Bar dataKey="amount" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
          </Card>
        </div>

        {/* Monthly trend */}
        {barData.length > 0 && (
          <Card>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 20 }}>Monthly spending</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => formatCurrency(v, currency)} />
                <Bar dataKey="amount" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Budget overview */}
        {currentProject?.budget > 0 && (
          <Card>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 16 }}>Budget overview</h3>
            <div style={{ display: 'flex', gap: 32, alignItems: 'center', flexWrap: 'wrap' }}>
              {[
                { label: 'Budget', value: formatCurrency(currentProject.budget, currency) },
                { label: 'Spent', value: formatCurrency(total, currency), accent: 'var(--accent)' },
                { label: 'Remaining', value: formatCurrency(Math.abs(currentProject.budget - total), currency) + (total > currentProject.budget ? ' over' : ''), accent: total > currentProject.budget ? 'var(--red)' : 'var(--green)' },
              ].map(({ label, value, accent }) => (
                <div key={label}>
                  <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                  <p style={{ fontSize: '22px', fontWeight: 700, color: accent || 'var(--text-primary)' }}>{value}</p>
                </div>
              ))}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: 6 }}>
                  <span>{Math.round((total / currentProject.budget) * 100)}% used</span>
                </div>
                <div style={{ height: 10, background: 'var(--surface-2)', borderRadius: 20, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 20, transition: 'width 0.5s', width: `${Math.min(100, (total / currentProject.budget) * 100)}%`, background: total > currentProject.budget ? 'var(--red)' : total > currentProject.budget * 0.85 ? 'var(--amber)' : 'var(--accent)' }} />
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
