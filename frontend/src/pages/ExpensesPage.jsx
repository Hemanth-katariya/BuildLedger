import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import {
  Button, Input, Textarea, Badge, Spinner, Empty, SelectField,
  Card, CardContent,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui'
import { formatCurrency, formatDate, formatDateInput, formatRecordedAt, formatDateTime, CATEGORIES, PAYMENT_MODES } from '@/utils/helpers'
import { Plus, Search, Download, Pencil, Trash2, ExternalLink, X, Receipt, Sparkles, Eye, Repeat, WifiOff } from 'lucide-react'
import { expensesApi, recurringApi, vendorsApi } from '@/utils/api'
import { queueExpense, isNetworkError, pendingCount } from '@/utils/offlineQueue'
import toast from 'react-hot-toast'
import { trackEvent } from '@/utils/analytics'

const EMPTY_FORM = { personName: '', amount: '', category: 'Labor', date: '', notes: '', invoiceNumber: '', paymentMode: 'Cash', tags: '' }
const CAT_BADGE = { Labor:'labor', Materials:'materials', Equipment:'equipment', Transport:'transport', Permits:'permits', Miscellaneous:'misc' }

function RecurringDialog({ open, onOpenChange, projectId }) {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ personName: '', amount: '', category: 'Labor', frequency: 'monthly', dayOfPeriod: '1' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    recurringApi.list(projectId).then(res => setTemplates(res.data.templates)).catch(() => {}).finally(() => setLoading(false))
  }, [projectId])

  useEffect(() => { if (open) load() }, [open, load])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await recurringApi.create(projectId, {
        ...form,
        amount: parseFloat(form.amount),
        dayOfPeriod: parseInt(form.dayOfPeriod),
      })
      toast.success('Recurring expense scheduled')
      setForm({ personName: '', amount: '', category: 'Labor', frequency: 'monthly', dayOfPeriod: '1' })
      load()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to schedule') }
    finally { setSaving(false) }
  }

  const toggle = async (t) => {
    try {
      await recurringApi.toggle(t._id, !t.active)
      load()
    } catch { toast.error('Failed to update') }
  }

  const remove = async (t) => {
    if (!confirm(`Stop the recurring "${t.personName}" expense?`)) return
    try {
      await recurringApi.delete(t._id)
      load()
    } catch { toast.error('Failed to delete') }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Recurring expenses</DialogTitle>
          <DialogDescription>Auto-log fixed costs like monthly labor wages or equipment rental.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-2.5 mt-2 pb-4 border-b border-border">
          <Input placeholder="Vendor / person" value={form.personName} onChange={e => setForm(f => ({ ...f, personName: e.target.value }))} required />
          <Input type="number" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0.01" step="0.01" />
          <SelectField value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </SelectField>
          <SelectField value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value, dayOfPeriod: '1' }))}>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </SelectField>
          {form.frequency === 'monthly' ? (
            <Input type="number" min="1" max="28" placeholder="Day of month (1-28)" value={form.dayOfPeriod}
              onChange={e => setForm(f => ({ ...f, dayOfPeriod: e.target.value }))} required />
          ) : (
            <SelectField value={form.dayOfPeriod} onChange={e => setForm(f => ({ ...f, dayOfPeriod: e.target.value }))}>
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d, i) => <option key={d} value={i}>{d}</option>)}
            </SelectField>
          )}
          <Button type="submit" size="sm" loading={saving} className="col-span-2">
            <Plus size={14} className="mr-1" /> Schedule
          </Button>
        </form>

        <div className="pt-1 max-h-[240px] overflow-y-auto space-y-2">
          {loading ? (
            <div className="flex justify-center py-6"><Spinner size={18} /></div>
          ) : templates.length === 0 ? (
            <p className="text-sm text-text-tertiary text-center py-4">No recurring expenses yet.</p>
          ) : (
            templates.map(t => (
              <div key={t._id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{t.personName} · {formatCurrency(t.amount)}</p>
                  <p className="text-[11px] text-text-tertiary">
                    {t.category} · {t.frequency} · next {formatDate(t.nextRunDate)} {!t.active && '· paused'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggle(t)}>
                    {t.active ? 'Pause' : 'Resume'}
                  </Button>
                  <button onClick={() => remove(t)} className="p-1.5 rounded-md text-text-tertiary hover:text-danger hover:bg-danger-light transition-colors bg-transparent border-none cursor-pointer">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function ExpensesPage() {
  const { projectId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { currentProject, fetchProject } = useProjects()
  const [expenses, setExpenses] = useState([])
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [category, setCategory] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [receipt, setReceipt] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [reviewing, setReviewing] = useState(null)
  const [showRecurring, setShowRecurring] = useState(false)
  const [offlineCount, setOfflineCount] = useState(() => pendingCount(projectId))
  const [vendorNames, setVendorNames] = useState([])
  const fileInputRef = useRef(null)

  useEffect(() => {
    vendorsApi.list(projectId).then(res => setVendorNames(res.data.vendors.map(v => v._id))).catch(() => {})
  }, [projectId])

  // Keep the offline-queue banner in sync if a background sync (App.jsx) completes
  // while this page happens to be open.
  useEffect(() => {
    const refresh = () => setOfflineCount(pendingCount(projectId))
    window.addEventListener('online', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [projectId])

  const fetchExpenses = useCallback(async (p = 1) => {
    setLoading(true)
    try {
      const params = { projectId, page: p, limit: 20 }
      if (search) params.search = search
      if (category) params.category = category
      if (filterDate) {
        params.startDate = filterDate
        params.endDate = filterDate
      }
      const res = await expensesApi.list(params)
      setExpenses(res.data.expenses)
      setTotal(res.data.total)
      setTotalAmount(res.data.totalAmount || 0)
      setPages(res.data.pages)
      setPage(p)
    } catch (err) {
      console.error('fetchExpenses error:', err.response?.data || err.message)
      toast.error(err.response?.data?.message || 'Failed to load expenses')
    }
    finally { setLoading(false) }
  }, [projectId, search, category, filterDate])

  useEffect(() => { fetchExpenses(1) }, [fetchExpenses])
  useEffect(() => { fetchProject(projectId).catch(() => {}) }, [projectId, fetchProject])

  // Keep the URL in sync so a header-search deep link (?search=...) both
  // pre-fills and stays shareable/bookmarkable.
  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (search) next.set('search', search); else next.delete('search')
    setSearchParams(next, { replace: true })
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const canReview = ['owner', 'admin'].includes(currentProject?.memberRole)
  const isViewer  = currentProject?.memberRole === 'viewer'

  const handleReview = async (id, approvalStatus) => {
    const rejectionReason = approvalStatus === 'rejected'
      ? window.prompt('Why is this expense being rejected?') : undefined
    if (approvalStatus === 'rejected' && !rejectionReason?.trim()) return
    setReviewing(id)
    try {
      await expensesApi.review(id, { approvalStatus, rejectionReason })
      toast.success(approvalStatus === 'approved' ? 'Expense approved' : 'Expense rejected')
      fetchExpenses(page)
      fetchProject(projectId)
    } catch (err) { toast.error(err.response?.data?.message || 'Unable to review expense') }
    finally { setReviewing(null) }
  }

  const openAdd = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, date: formatDateInput(new Date()) })
    setReceipt(null)
    setShowForm(true)
  }

  const openEdit = (e) => {
    setEditing(e)
    setForm({ personName: e.personName, amount: e.amount, category: e.category, date: formatDateInput(e.date), notes: e.notes || '', invoiceNumber: e.invoiceNumber || '', paymentMode: e.paymentMode, tags: e.tags?.join(', ') || '' })
    setReceipt(null)
    setShowForm(true)
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    setSaving(true)
    const fields = {
      personName: form.personName,
      amount: form.amount,
      category: form.category,
      date: form.date,
      notes: form.notes,
      invoiceNumber: form.invoiceNumber,
      paymentMode: form.paymentMode,
      tags: JSON.stringify(form.tags.split(',').map(t => t.trim()).filter(Boolean)),
    }
    try {
      const fd = new FormData()
      fd.append('projectId', projectId)
      Object.entries(fields).forEach(([k, v]) => fd.append(k, v))
      if (receipt) fd.append('receipt', receipt)

      if (editing) {
        await expensesApi.update(editing._id, fd)
        toast.success('Expense updated')
      } else {
        await expensesApi.create(fd)
        toast.success('Expense added')
        trackEvent('add_expense', {
          category: form.category,
          payment_mode: form.paymentMode,
          value: parseFloat(form.amount),
        })
      }
      setShowForm(false)
      fetchExpenses(editing ? page : 1)
    } catch (err) {
      // Offline fallback: only for new, receipt-less entries — files can't be
      // queued in localStorage, so those still need a real connection.
      if (!editing && !receipt && isNetworkError(err)) {
        const count = queueExpense(projectId, fields)
        setOfflineCount(count)
        toast('Saved offline — will sync automatically when back online.', { icon: '📡' })
        setShowForm(false)
      } else {
        toast.error(err.response?.data?.message || 'Failed to save')
      }
    }
    finally { setSaving(false) }
  }

  const handleDeleteClick = (id) => { setDeleteTargetId(id) }

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return
    setDeleting(deleteTargetId)
    try {
      await expensesApi.delete(deleteTargetId)
      toast.success('Deleted')
      trackEvent('delete_expense')
      fetchExpenses(page)
    } catch { toast.error('Failed to delete') }
    finally { setDeleting(null); setDeleteTargetId(null) }
  }

  const handleScanReceipt = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setScanning(true)
    const toastId = toast.loading('Analyzing receipt with AI...')
    try {
      const fd = new FormData()
      fd.append('receipt', file)
      // Pass a dummy projectId because uploadReceipt middleware needs it
      fd.append('projectId', projectId)
      const res = await expensesApi.parseReceipt(fd)

      const { personName, amount, category, date, notes } = res.data.extractedData

      setForm(prev => ({
        ...prev,
        personName: personName || prev.personName,
        amount: amount || prev.amount,
        category: category || prev.category,
        date: date || prev.date,
        notes: notes || prev.notes,
      }))

      setReceipt(file) // Auto-attach the receipt to the form
      toast.success('Receipt scanned successfully!', { id: toastId })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to scan receipt', { id: toastId })
    } finally {
      setScanning(false)
      e.target.value = '' // Reset input
    }
  }

  const handleExport = async () => {
    try {
      const res = await expensesApi.export(projectId)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = `expenses.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Export failed') }
  }

  const currency = currentProject?.currency || 'INR'
  const hasFilters = search || category || filterDate

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-text-primary">Expenses</h1>
          <p className="text-sm text-text-tertiary mt-0.5">
            {total} entries found · Search Total: {formatCurrency(totalAmount, currency)} · ({formatCurrency(expenses.reduce((s, e) => s + e.amount, 0), currency)} on this page)
          </p>
        </div>
        <div className="flex gap-2">
          {!isViewer && (
            <Button variant="outline" size="sm" onClick={() => setShowRecurring(true)}>
              <Repeat size={14} /> Recurring
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download size={14} /> Export CSV
          </Button>
          {!isViewer && (
            <Button size="sm" onClick={openAdd}>
              <Plus size={14} /> Add expense
            </Button>
          )}
        </div>
      </div>

      {/* Offline queue banner */}
      {offlineCount > 0 && (
        <div className="mb-4 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-warning-light border border-warning/20 text-sm text-warning">
          <WifiOff size={15} className="shrink-0" />
          <span>{offlineCount} expense{offlineCount !== 1 ? 's' : ''} saved offline, waiting to sync once you're back online.</span>
        </div>
      )}

      {/* View-only banner for viewers */}
      {isViewer && (
        <div className="mb-4 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-accent/8 border border-accent/20 text-sm text-accent">
          <Eye size={15} className="shrink-0" />
          <span>You have <strong>view-only access</strong> to this project. Go to <strong>Settings → Request edit access</strong> to ask for permission to add or edit expenses.</span>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-5">
        <CardContent className="p-3">
          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input
                placeholder="Search vendor, notes…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
              />
            </div>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border bg-background text-sm text-text-primary cursor-pointer outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent appearance-none transition-all"
            >
              <option value="">All categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              type="date"
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              title="Filter by date"
              className="h-9 px-3 rounded-lg border border-border bg-background text-sm text-text-primary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all cursor-pointer"
            />
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setCategory(''); setFilterDate('') }}>
                <X size={13} /> Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={24} /></div>
      ) : expenses.length === 0 ? (
        <Empty
          icon={Receipt}
          title="No expenses found"
          subtitle="Add your first expense or adjust the filters."
          action={!isViewer && <Button size="sm" onClick={openAdd}><Plus size={14} /> Add expense</Button>}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow className="bg-surface-2/50">
                <TableHead className="w-[130px]">Date</TableHead>
                <TableHead>Vendor / Person</TableHead>
                <TableHead className="w-[110px]">Category</TableHead>
                <TableHead className="w-[90px]">Status</TableHead>
                <TableHead className="w-[90px]">Mode</TableHead>
                <TableHead className="w-[80px]">By</TableHead>
                <TableHead className="w-[110px] text-right">Amount</TableHead>
                <TableHead className="w-[70px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map(e => (
                <TableRow key={e._id}>
                  <TableCell className="py-2.5">
                    <p className="text-[13px] font-medium text-text-primary whitespace-nowrap">
                      {formatDate(e.date)}
                    </p>
                    {e.createdAt && (
                      <p
                        className="text-[10.5px] text-text-tertiary whitespace-nowrap mt-0.5"
                        title={`Recorded: ${formatDateTime(e.createdAt)}`}
                      >
                        Recorded: {formatRecordedAt(e.createdAt)}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-text-primary">{e.personName}</p>
                    {(e.notes || e.invoiceNumber) && (
                      <p className="text-xs text-text-tertiary truncate max-w-[240px]">
                        {e.invoiceNumber && <span className="font-mono">#{e.invoiceNumber}</span>}
                        {e.invoiceNumber && e.notes && ' · '}
                        {e.notes}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={CAT_BADGE[e.category] || 'secondary'}>{e.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={e.approvalStatus === 'approved' ? 'success' : e.approvalStatus === 'rejected' ? 'danger' : 'warning'}>
                      {e.approvalStatus || 'approved'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-text-tertiary">{e.paymentMode}</TableCell>
                  <TableCell className="text-xs text-text-tertiary">{e.addedBy?.name?.split(' ')[0]}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-sm font-semibold text-text-primary">{formatCurrency(e.amount, currency)}</span>
                      {e.receipt?.url && (
                        <a href={e.receipt.url} target="_blank" rel="noopener noreferrer" title="View receipt">
                          <ExternalLink size={12} className="text-accent" />
                        </a>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-end">
                      {canReview && e.approvalStatus === 'pending' && (
                        <>
                          <button onClick={() => handleReview(e._id, 'approved')} disabled={reviewing === e._id} title="Approve"
                            className="px-1.5 text-xs rounded-md text-success hover:bg-success-light border-0 bg-transparent cursor-pointer disabled:opacity-50">Approve</button>
                          <button onClick={() => handleReview(e._id, 'rejected')} disabled={reviewing === e._id} title="Reject"
                            className="px-1.5 text-xs rounded-md text-danger hover:bg-danger-light border-0 bg-transparent cursor-pointer disabled:opacity-50">Reject</button>
                        </>
                      )}
                      {!isViewer && (
                        <>
                          <button onClick={() => openEdit(e)} className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors bg-transparent border-none cursor-pointer">
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => handleDeleteClick(e._id)} disabled={deleting === e._id}
                            className="p-1.5 rounded-md text-text-tertiary hover:text-danger hover:bg-danger-light transition-colors bg-transparent border-none cursor-pointer disabled:opacity-50">
                            {deleting === e._id ? <Spinner size={13} /> : <Trash2 size={13} />}
                          </button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex gap-1.5 justify-center mt-5">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              onClick={() => fetchExpenses(i + 1)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-all cursor-pointer border ${
                page === i + 1
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-surface text-text-primary border-border hover:bg-surface-2'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <Dialog open={Boolean(deleteTargetId)} onOpenChange={() => setDeleteTargetId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete expense</DialogTitle>
            <DialogDescription>This expense will be moved to the recovery bin. Continue?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTargetId(null)}>Cancel</Button>
            <Button variant="destructive" loading={deleting === deleteTargetId} onClick={handleDeleteConfirm}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Form */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{editing ? 'Edit expense' : 'Add expense'}</DialogTitle>
                {editing?.createdAt && (
                  <p className="text-xs text-text-tertiary mt-0.5">Recorded on {formatDateTime(editing.createdAt)}</p>
                )}
              </div>
              {!editing && (
                <div>
                  <input type="file" accept="image/*,.pdf" className="hidden" ref={fileInputRef} onChange={handleScanReceipt} />
                  <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} loading={scanning} className="bg-accent/10 text-accent hover:bg-accent/20 border-0 h-8">
                    {!scanning && <Sparkles size={14} className="mr-1.5" />}
                    Auto-fill with AI
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input label="Person / Vendor *" placeholder="Ramesh (Mason)" value={form.personName} list="vendor-suggestions"
                  onChange={e => setForm(p => ({ ...p, personName: e.target.value }))} required />
                <datalist id="vendor-suggestions">
                  {vendorNames.map(name => <option key={name} value={name} />)}
                </datalist>
              </div>
              <Input label="Amount *" type="number" placeholder="25000" value={form.amount}
                onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required min="0.01" step="0.01" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <SelectField label="Category" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </SelectField>
              <SelectField label="Payment mode" value={form.paymentMode} onChange={e => setForm(p => ({ ...p, paymentMode: e.target.value }))}>
                {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
              </SelectField>
              <Input label="Expense date *" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Invoice / bill number (optional)" placeholder="INV-1042" value={form.invoiceNumber}
                onChange={e => setForm(p => ({ ...p, invoiceNumber: e.target.value }))} />
              <Input label="Tags (comma-separated)" placeholder="sand, bricks, phase-1" value={form.tags}
                onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
            </div>
            <Textarea label="Notes (optional)" placeholder="Details about this payment…" value={form.notes}
              onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            <div>
              <label className="text-sm font-medium text-text-secondary block mb-1.5">Receipt (optional)</label>
              <input type="file" accept="image/*,.pdf" onChange={e => setReceipt(e.target.files[0])}
                className="text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text-primary hover:file:bg-border file:cursor-pointer file:transition-colors" />
              {editing?.receipt?.url && !receipt && (
                <p className="text-xs text-text-tertiary mt-1.5">
                  Existing: <a href={editing.receipt.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">View</a>
                </p>
              )}
              {!editing && (
                <p className="text-[11px] text-text-tertiary mt-1.5">
                  No signal at the site? Leave the receipt blank — entries without a receipt file can be saved offline and will sync automatically.
                </p>
              )}
            </div>
            <DialogFooter className="border-t border-border pt-4">
              <Button variant="ghost" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Add expense'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <RecurringDialog open={showRecurring} onOpenChange={setShowRecurring} projectId={projectId} />
    </div>
  )
}
