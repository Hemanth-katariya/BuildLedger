import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import {
  Spinner, Empty, Badge, Card, CardHeader, CardTitle, CardContent,
  StatCard, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Separator,
} from '@/components/ui'
import { formatCurrency, formatDate, CATEGORY_COLORS } from '@/utils/helpers'
import { Search, Users, DollarSign, CreditCard, Calendar } from 'lucide-react'
import { vendorsApi, expensesApi } from '@/utils/api'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

const SkeletonListLoader = () => (
  <Card>
    <CardContent className="p-0 divide-y divide-border">
      {[1, 2, 3].map(i => (
        <div key={i} className="p-4">
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded skeleton" />
              <div className="h-3 w-1/2 rounded skeleton" />
            </div>
            <div className="h-4 w-20 rounded skeleton" />
          </div>
          <div className="flex gap-1.5 mt-2">
            {[1, 2].map(j => (
              <div key={j} className="h-5 w-15 rounded skeleton" />
            ))}
          </div>
        </div>
      ))}
      <div className="p-3 bg-surface-2 flex justify-between">
        <div className="h-3 w-24 rounded skeleton" />
        <div className="h-3 w-20 rounded skeleton" />
      </div>
    </CardContent>
  </Card>
)

const SkeletonDetailLoader = () => (
  <Card>
    <CardContent className="p-6 space-y-6">
      <div className="space-y-3">
        <div className="h-6 w-2/5 rounded skeleton" />
        <div className="flex gap-5 flex-wrap">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-15 rounded skeleton" />
              <div className="h-5 w-24 rounded skeleton" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <div className="h-3 w-28 rounded skeleton" />
        {[1, 2, 3].map(i => (
          <div key={i} className="flex justify-between items-center py-2.5 border-b border-border last:border-0">
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-1/3 rounded skeleton" />
              <div className="h-3 w-1/5 rounded skeleton" />
            </div>
            <div className="h-4 w-28 rounded skeleton" />
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

export default function VendorsPage() {
  const { projectId } = useParams()
  const { currentProject } = useProjects()
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [vendorExpenses, setVendorExpenses] = useState([])
  const [loadingExp, setLoadingExp] = useState(false)
  const currency = currentProject?.currency || 'INR'

  useEffect(() => {
    vendorsApi.list(projectId)
      .then(res => setVendors(res.data.vendors))
      .catch(() => toast.error('Failed to load vendors'))
      .finally(() => setLoading(false))
  }, [projectId])

  const selectVendor = async (vendor) => {
    setSelected(vendor)
    setLoadingExp(true)
    try {
      const res = await expensesApi.list({ projectId, search: vendor._id, limit: 100 })
      // Filter client-side for exact name match (search is a partial match)
      setVendorExpenses(res.data.expenses.filter(e => e.personName === vendor._id))
    } catch { toast.error('Failed to load vendor details') }
    finally { setLoadingExp(false) }
  }

  const filtered = vendors.filter(v => !search || v._id.toLowerCase().includes(search.toLowerCase()))
  const totalPaid = filtered.reduce((s, v) => s + v.totalPaid, 0)

  return (
    <div className="p-7 animate-fade-in">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Vendors</h1>
        <p className="text-sm text-text-tertiary mt-1">All persons and vendors you've paid</p>
      </div>

      <div className="grid grid-cols-[320px_1fr] gap-5 items-start">
        {/* Vendor list panel */}
        <div>
          {/* Search */}
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
            <input
              placeholder="Search vendors…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full h-9 pl-8 pr-3 text-sm rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all duration-200"
            />
          </div>

          {loading
            ? <SkeletonListLoader />
            : filtered.length === 0
              ? <Empty icon={Users} title="No vendors" subtitle="Add expenses to see vendors here." />
              : (
                <Card className="overflow-hidden">
                  <div className="divide-y divide-border">
                    {filtered.map((v) => (
                      <div
                        key={v._id}
                        onClick={() => selectVendor(v)}
                        className={cn(
                          'px-4 py-3 cursor-pointer transition-colors duration-150',
                          selected?._id === v._id
                            ? 'bg-accent/10'
                            : 'hover:bg-surface-2'
                        )}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className={cn(
                              'text-sm font-semibold',
                              selected?._id === v._id ? 'text-accent' : 'text-text-primary'
                            )}>
                              {v._id}
                            </p>
                            <p className="text-xs text-text-tertiary mt-0.5">
                              {v.count} payment{v.count !== 1 ? 's' : ''} · Last: {formatDate(v.lastPayment)}
                            </p>
                          </div>
                          <span className={cn(
                            'text-sm font-bold',
                            selected?._id === v._id ? 'text-accent' : 'text-text-primary'
                          )}>
                            {formatCurrency(v.totalPaid, currency)}
                          </span>
                        </div>
                        <div className="flex gap-1 flex-wrap mt-1.5">
                          {v.categories.map(c => {
                            const catMap = {
                              Labor: 'labor', Materials: 'materials', Equipment: 'equipment',
                              Transport: 'transport', Permits: 'permits',
                            }
                            return (
                              <Badge key={c} variant={catMap[c] || 'secondary'} className="text-[10px]">
                                {c}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Footer */}
                  <div className="px-4 py-2.5 bg-surface-2 border-t border-border flex justify-between">
                    <span className="text-xs text-text-tertiary">
                      {filtered.length} vendor{filtered.length !== 1 ? 's' : ''}
                    </span>
                    <span className="text-sm font-semibold text-text-primary">
                      {formatCurrency(totalPaid, currency)}
                    </span>
                  </div>
                </Card>
              )}
        </div>

        {/* Detail panel */}
        {!selected
          ? (
            <Card className="flex flex-col items-center justify-center py-16">
              <p className="text-4xl mb-3">👷</p>
              <p className="text-text-secondary font-medium">Select a vendor to see their payments</p>
            </Card>
          )
          : (
            <Card>
              <CardContent className="p-6">
                {/* Vendor header */}
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-text-primary mb-4">{selected._id}</h2>
                  <div className="flex gap-5 flex-wrap">
                    {[
                      { label: 'Total paid', value: formatCurrency(selected.totalPaid, currency), accent: true },
                      { label: 'Payments', value: selected.count },
                      { label: 'First', value: formatDate(selected.firstPayment) },
                      { label: 'Last', value: formatDate(selected.lastPayment) },
                    ].map(({ label, value, accent }) => (
                      <div key={label}>
                        <p className="text-[11px] text-text-tertiary uppercase tracking-wider">{label}</p>
                        <p className={cn(
                          accent ? 'text-xl font-bold text-accent' : 'text-sm font-medium text-text-primary'
                        )}>
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Payment history */}
                {loadingExp
                  ? <SkeletonDetailLoader />
                  : (
                    <div>
                      <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-3">
                        Payment history
                      </h3>
                      {vendorExpenses.length === 0 ? (
                        <p className="text-sm text-text-tertiary py-4">No payment records found.</p>
                      ) : (
                        <div className="divide-y divide-border">
                          {vendorExpenses.map((e) => {
                            const catMap = {
                              Labor: 'labor', Materials: 'materials', Equipment: 'equipment',
                              Transport: 'transport', Permits: 'permits',
                            }
                            return (
                              <div key={e._id} className="flex justify-between items-center py-2.5">
                                <div>
                                  <p className="text-sm font-medium text-text-primary">{formatDate(e.date)}</p>
                                  {e.notes && <p className="text-xs text-text-tertiary">{e.notes}</p>}
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <Badge variant={catMap[e.category] || 'secondary'}>{e.category}</Badge>
                                  <span className="text-sm font-semibold text-text-primary">{formatCurrency(e.amount, currency)}</span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
              </CardContent>
            </Card>
          )}
      </div>
    </div>
  )
}
