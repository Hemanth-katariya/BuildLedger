import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { Spinner, Card, CardHeader, CardTitle, CardContent, Empty, Progress } from '@/components/ui'
import { formatCurrency, CHART_COLORS, CATEGORY_COLORS } from '@/utils/helpers'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { expensesApi } from '@/utils/api'
import { BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const CustomTooltip = ({ active, payload, label, currency = 'INR' }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface border border-border rounded-xl p-3 shadow-lg text-xs z-50 min-w-[150px]">
        {label && <p className="font-medium text-text-secondary mb-1.5 pb-1 border-b border-border/60">{label}</p>}
        {payload.map((entry, i) => {
          const color = entry.color || entry.fill || '#f59e0b'
          return (
            <div key={i} className="flex items-center justify-between gap-4 py-0.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style={{ backgroundColor: color }} />
                <span className="text-text-primary font-medium">{entry.name || 'Amount'}</span>
              </div>
              <span className="font-bold text-text-primary">{formatCurrency(entry.value, currency)}</span>
            </div>
          )
        })}
      </div>
    )
  }
  return null
}

const getCategoryColor = (name, idx) => {
  if (CATEGORY_COLORS[name] && CATEGORY_COLORS[name].color) {
    return CATEGORY_COLORS[name].color
  }
  return CHART_COLORS[idx % CHART_COLORS.length]
}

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

  if (loading) return (
    <div className="flex justify-center items-center py-20">
      <Spinner size={28} />
    </div>
  )

  const currency = currentProject?.currency || 'INR'
  const pieData = data?.byCategory?.map(c => ({ name: c._id, value: c.total })) || []
  const barData = data?.byMonth?.map(m => ({ name: `${MONTHS[m._id.month - 1]} ${m._id.year}`, amount: m.total })) || []
  const total = pieData.reduce((s, c) => s + c.value, 0)

  if (total === 0) return (
    <div className="p-7 animate-fade-in">
      <h1 className="text-xl font-bold text-text-primary mb-6">Analytics</h1>
      <Empty icon={BarChart3} title="No data yet" subtitle="Add expenses to see charts here" />
    </div>
  )

  const budgetPercent = currentProject?.budget > 0
    ? Math.min(100, Math.round((total / currentProject.budget) * 100))
    : 0
  const isOverBudget = currentProject?.budget > 0 && total > currentProject.budget
  const isNearBudget = currentProject?.budget > 0 && total > currentProject.budget * 0.85

  return (
    <div className="p-7 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Analytics</h1>
        <p className="text-sm text-text-tertiary mt-1">Visualize your spending patterns and project trends</p>
      </div>

      <div className="flex flex-col gap-6">
        {/* Two-column charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Category pie */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Spending by category</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-6 items-center flex-wrap">
                <ResponsiveContainer width={200} height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none">
                      {pieData.map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={getCategoryColor(entry.name, i)} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip currency={currency} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3 min-w-[180px]">
                  {pieData.map((c, i) => {
                    const col = getCategoryColor(c.name, i)
                    const pct = total > 0 ? Math.round((c.value / total) * 100) : 0
                    return (
                      <div key={c.name} className="space-y-1">
                        <div className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: col }} />
                            <span className="font-medium text-text-primary">{c.name}</span>
                          </div>
                          <div className="text-right flex items-center gap-2">
                            <span className="font-semibold text-text-primary">{formatCurrency(c.value, currency)}</span>
                            <span className="text-xs text-text-tertiary w-8 text-right">({pct}%)</span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: col }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top vendors bar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Top vendors</CardTitle>
            </CardHeader>
            <CardContent>
              {!data?.byVendor?.length
                ? <p className="text-sm text-text-tertiary">No vendor data</p>
                : (
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart
                      data={data.byVendor.slice(0, 6).map(v => ({
                        name: v._id.length > 15 ? v._id.slice(0, 15) + '…' : v._id,
                        amount: v.total
                      }))}
                      layout="vertical"
                      margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                        axisLine={{ stroke: '#1e293b' }}
                        tickLine={{ stroke: '#1e293b' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#f8fafc', fontWeight: 500 }}
                        width={100}
                        axisLine={{ stroke: '#1e293b' }}
                        tickLine={false}
                      />
                      <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
                      <Bar dataKey="amount" name="Total Spent" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
            </CardContent>
          </Card>
        </div>

        {/* Monthly trend */}
        {barData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Monthly spending</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={barData} margin={{ top: 10, right: 15, bottom: 5, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 500 }}
                    axisLine={{ stroke: '#1e293b' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                    axisLine={{ stroke: '#1e293b' }}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
                  <Bar dataKey="amount" name="Monthly Total" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Budget overview */}
        {currentProject?.budget > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Budget overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-8 items-center flex-wrap">
                {[
                  { label: 'Budget', value: formatCurrency(currentProject.budget, currency), colorClass: 'text-text-primary' },
                  { label: 'Spent', value: formatCurrency(total, currency), colorClass: 'text-accent' },
                  { label: 'Remaining', value: formatCurrency(Math.abs(currentProject.budget - total), currency) + (total > currentProject.budget ? ' over' : ''), colorClass: isOverBudget ? 'text-danger' : 'text-success' },
                ].map(({ label, value, colorClass }) => (
                  <div key={label}>
                    <p className="text-[11px] text-text-tertiary uppercase tracking-wider">{label}</p>
                    <p className={cn('text-xl font-bold', colorClass)}>{value}</p>
                  </div>
                ))}
                <div className="flex-1 min-w-[200px]">
                  <div className="flex justify-between text-xs text-text-tertiary mb-1.5">
                    <span>{budgetPercent}% used</span>
                  </div>
                  <Progress
                    value={budgetPercent}
                    className="h-2.5"
                    indicatorClassName={cn(
                      isOverBudget ? 'bg-danger' : isNearBudget ? 'bg-warning' : 'bg-accent'
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
