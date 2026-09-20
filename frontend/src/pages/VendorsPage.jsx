import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import {
  Spinner, Empty, Badge, Card, CardHeader, CardTitle, CardContent,
  StatCard, Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Separator,
} from '@/components/ui'
import { formatCurrency, formatDate, CATEGORY_COLORS } from '@/utils/helpers'
import { Search, Users, DollarSign, CreditCard, Calendar, Phone, Pencil, Check, X } from 'lucide-react'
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
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({ phone: '', gstin: '', notes: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const isViewer = currentProject?.memberRole === 'viewer'
  const currency = currentProject?.currency || 'INR'

  const loadVendors = () =>
    vendorsApi.list(projectId)
      .then(res => setVendors(res.data.vendors))
      .catch(() => toast.error('Failed to load vendors'))
      .finally(() => setLoading(false))

  useEffect(() => { loadVendors() }, [projectId]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectVendor = async (vendor) => {
    setSelected(vendor)
    setEditingProfile(false)
    setProfileForm({ phone: vendor.phone || '', gstin: vendor.gstin || '', notes: vendor.notes || '' })
    setLoadingExp(true)
    try {
      const res = await expensesApi.list({ projectId, search: vendor._id, limit: 100 })
      // Filter client-side for exact name match (search is a partial match)
      setVendorExpenses(res.data.expenses.filter(e => e.personName === vendor._id))
    } catch { toast.error('Failed to load vendor details') }
    finally { setLoadingExp(false) }
  }

  const handleSaveProfile = async () => {
    setSavingProfile(true)
    try {
      await vendorsApi.saveProfile(projectId, { name: selected._id, ...profileForm })
      toast.success('Vendor details saved')
      setEditingProfile(false)
      const res = await vendorsApi.list(projectId)
      setVendors(res.data.vendors)
      const updated = res.data.vendors.find(v => v._id === selected._id)
      if (updated) setSelected(updated)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save') }
    finally { setSavingProfile(false) }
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
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-text-primary">{selected._id}</h2>
                    {!isViewer && !editingProfile && (
                      <button
                        onClick={() => setEditingProfile(true)}
                        className="flex items-center gap-1 text-xs text-accent hover:text-accent-dark bg-transparent border-none cursor-pointer"
                      >
                        <Pencil size={12} /> {selected.phone || selected.gstin || selected.notes ? 'Edit details' : 'Add contact details'}
                      </button>
                    )}
                  </div>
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

                  {editingProfile ? (
                    <div className="mt-4 p-4 rounded-xl bg-surface-2 border border-border space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-text-secondary">Phone</label>
                          <input
                            value={profileForm.phone}
                            onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                            placeholder="+91 98765 43210"
                            className="flex h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-text-secondary">GSTIN</label>
                          <input
                            value={profileForm.gstin}
                            onChange={e => setProfileForm(f => ({ ...f, gstin: e.target.value.toUpperCase() }))}
                            placeholder="22AAAAA0000A1Z5"
                            className="flex h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-text-secondary">Notes</label>
                        <textarea
                          value={profileForm.notes}
                          onChange={e => setProfileForm(f => ({ ...f, notes: e.target.value }))}
                          rows={2}
                          placeholder="Advance paid, credit terms, etc."
                          className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface text-text-primary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent resize-none"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditingProfile(false)} className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md text-text-secondary hover:bg-surface border border-border bg-transparent cursor-pointer">
                          <X size={12} /> Cancel
                        </button>
                        <button onClick={handleSaveProfile} disabled={savingProfile} className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md text-white bg-accent hover:bg-accent-dark border-none cursor-pointer disabled:opacity-50">
                          <Check size={12} /> {savingProfile ? 'Saving…' : 'Save'}
                        </button>
                      </div>
                    </div>
                  ) : (selected.phone || selected.gstin || selected.notes) ? (
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-text-secondary">
                      {selected.phone && <span className="flex items-center gap-1.5"><Phone size={12} className="text-accent" /> {selected.phone}</span>}
                      {selected.gstin && <span className="font-mono">{selected.gstin}</span>}
                      {selected.notes && <span className="italic">"{selected.notes}"</span>}
                    </div>
                  ) : null}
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
