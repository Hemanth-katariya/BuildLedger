import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { Spinner, Card, CardHeader, CardTitle, CardContent, Empty, Progress } from '@/components/ui'
import { formatCurrency, CHART_COLORS } from '@/utils/helpers'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { expensesApi } from '@/utils/api'
import { BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'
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
        <p className="text-sm text-text-tertiary mt-1">Visualize your spending patterns</p>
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
              <div className="flex gap-5 items-center flex-wrap">
                <ResponsiveContainer width={200} height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                      {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {pieData.map((c, i) => (
                    <div key={c.name} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                        <span className="text-sm text-text-primary">{c.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-text-primary">{formatCurrency(c.value, currency)}</p>
                        <p className="text-[11px] text-text-tertiary">{Math.round((c.value / total) * 100)}%</p>
                      </div>
                    </div>
                  ))}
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
                ? <p className="text-sm text-text-tertiary">No data</p>
                : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={data.byVendor.slice(0, 6).map(v => ({ name: v._id.length > 12 ? v._id.slice(0, 12) + '…' : v._id, amount: v.total }))} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--text-tertiary))' }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--text-primary))' }} width={90} />
                      <Tooltip formatter={v => formatCurrency(v, currency)} />
                      <Bar dataKey="amount" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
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
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={barData} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--text-tertiary))' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--text-tertiary))' }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => formatCurrency(v, currency)} />
                  <Bar dataKey="amount" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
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
