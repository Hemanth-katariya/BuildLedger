import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import { StatCard, Spinner, Badge, Card, CardContent, CardHeader, CardTitle, Progress, Button } from '@/components/ui'
import { formatCurrency, formatDate, CATEGORY_COLORS } from '@/utils/helpers'
import { AlertTriangle, Receipt, IndianRupee, Wallet, Calendar, Hash, ArrowRight, MapPin } from 'lucide-react'
import { expensesApi } from '@/utils/api'
import toast from 'react-hot-toast'

const CAT_BADGE_MAP = {
  Labor: 'labor', Materials: 'materials', Equipment: 'equipment',
  Transport: 'transport', Permits: 'permits', Miscellaneous: 'misc',
}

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
        const [projRes, anRes, exRes] = await Promise.allSettled([
          fetchProject(projectId),
          expensesApi.analytics(projectId),
          expensesApi.list({ projectId, limit: 5 }),
        ])
        if (projRes.status === 'rejected') {
          console.error('Project fetch error:', projRes.reason)
          toast.error('Failed to load project details')
        }
        if (anRes.status === 'fulfilled') {
          setAnalytics(anRes.value.data)
        } else {
          console.error('Analytics fetch error:', anRes.reason)
        }
        if (exRes.status === 'fulfilled') {
          setRecentExpenses(exRes.value.data.expenses)
        } else {
          console.error('Recent expenses fetch error:', exRes.reason)
        }
      } catch (err) {
        toast.error('Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [projectId])

  if (loading) return <div className="flex justify-center py-20"><Spinner size={28} /></div>
  if (!currentProject) return null

  const totalSpent = currentProject.totalSpent || 0
  const budget = currentProject.budget || 0
  const remaining = budget - totalSpent
  const budgetPct = budget > 0 ? Math.round((totalSpent / budget) * 100) : null
  const budgetStatus = !budget ? null : budgetPct >= 100 ? 'over' : budgetPct >= 85 ? 'warning' : 'ok'

  return (
    <div className="max-w-[1100px] animate-fade-in">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-[22px] font-bold tracking-tight text-text-primary">{currentProject.name}</h1>
        {currentProject.location && (
          <p className="text-sm text-text-tertiary mt-1 flex items-center gap-1">
            <MapPin size={12} /> {currentProject.location}
          </p>
        )}
      </div>

      {/* Budget Alerts */}
      {budgetStatus === 'over' && (
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-danger-light border border-danger/20 mb-5 animate-slide-down">
          <AlertTriangle size={16} className="text-danger shrink-0" />
          <span className="text-sm text-danger font-medium">
            Over budget by {formatCurrency(Math.abs(remaining), currentProject.currency)}
          </span>
        </div>
      )}
      {budgetStatus === 'warning' && (
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-warning-light border border-warning/20 mb-5 animate-slide-down">
          <AlertTriangle size={16} className="text-warning shrink-0" />
          <span className="text-sm text-warning font-medium">
            {budgetPct}% of budget used — approaching limit
          </span>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <StatCard
          accent
          label="Total Spent"
          value={formatCurrency(totalSpent, currentProject.currency)}
          subtitle={budget > 0 ? `of ${formatCurrency(budget, currentProject.currency)}` : 'No budget set'}
          icon={IndianRupee}
        />
        {budget > 0 && (
          <StatCard
            label="Remaining"
            value={formatCurrency(Math.max(0, remaining), currentProject.currency)}
            subtitle={`${100 - (budgetPct || 0)}% left`}
            icon={Wallet}
          />
        )}
        <StatCard
          label="This Month"
          value={formatCurrency(analytics?.byMonth?.slice(-1)[0]?.total || 0, currentProject.currency)}
          subtitle="current month"
          icon={Calendar}
        />
        <StatCard
          label="Transactions"
          value={analytics?.byCategory?.reduce((s, c) => s + c.count, 0) || 0}
          subtitle="total entries"
          icon={Hash}
        />
      </div>

      {/* Category + Vendor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        {/* By Category — compares against the per-category budget set in Settings when one exists */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[14px]">By category</CardTitle>
          </CardHeader>
          <CardContent>
            {!analytics?.byCategory?.length ? (
              <p className="text-sm text-text-tertiary">No expenses yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.byCategory.map(c => {
                  const categoryBudget = currentProject.categoryBudgets?.[c._id]
                  const hasCategoryBudget = categoryBudget > 0
                  const pct = hasCategoryBudget
                    ? Math.min(100, (c.total / categoryBudget) * 100)
                    : (totalSpent > 0 ? (c.total / totalSpent) * 100 : 0)
                  const isOver = hasCategoryBudget && c.total > categoryBudget
                  const col = CATEGORY_COLORS[c._id] || { color: 'var(--text-secondary)', bg: 'var(--surface-2)' }
                  return (
                    <div key={c._id}>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-sm font-medium text-text-primary">{c._id}</span>
                        <span className={`text-sm ${isOver ? 'text-danger font-semibold' : 'text-text-secondary'}`}>
                          {formatCurrency(c.total, currentProject.currency)}
                          {hasCategoryBudget && ` / ${formatCurrency(categoryBudget, currentProject.currency)}`}
                        </span>
                      </div>
                      <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: isOver ? 'var(--color-danger, #ef4444)' : col.color }}
                        />
                      </div>
                      {isOver && (
                        <p className="text-[11px] text-danger mt-1">
                          Over budget by {formatCurrency(c.total - categoryBudget, currentProject.currency)}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Vendors */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[14px]">Top vendors</CardTitle>
          </CardHeader>
          <CardContent>
            {!analytics?.byVendor?.length ? (
              <p className="text-sm text-text-tertiary">No expenses yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.byVendor.slice(0, 5).map((v, i) => (
                  <div key={v._id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-md bg-surface-2 text-text-tertiary text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-text-primary">{v._id}</p>
                        <p className="text-xs text-text-tertiary">{v.count} payment{v.count !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-text-primary">
                      {formatCurrency(v.total, currentProject.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Expenses */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-[14px]">Recent expenses</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/projects/${projectId}/expenses`)}
            className="text-accent hover:text-accent-dark"
          >
            View all <ArrowRight size={14} />
          </Button>
        </CardHeader>
        <CardContent>
          {recentExpenses.length === 0 ? (
            <p className="text-sm text-text-tertiary text-center py-6">No expenses yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {recentExpenses.map(e => {
                const col = CATEGORY_COLORS[e.category] || { color: 'var(--text-secondary)', bg: 'var(--surface-2)' }
                return (
                  <div key={e._id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: col.bg }}
                      >
                        <Receipt size={15} style={{ color: col.color }} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-primary">{e.personName}</p>
                        <p className="text-xs text-text-tertiary">{formatDate(e.date)} · {e.paymentMode}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-text-primary">
                        {formatCurrency(e.amount, currentProject.currency)}
                      </p>
                      <Badge variant={CAT_BADGE_MAP[e.category] || 'secondary'} className="mt-0.5">
                        {e.category}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
