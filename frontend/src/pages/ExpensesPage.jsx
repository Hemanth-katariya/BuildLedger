import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import {
  Button, Input, Textarea, Badge, Spinner, Empty, SelectField,
  Card, CardContent,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui'
import { formatCurrency, formatDate, formatDateInput, CATEGORIES, PAYMENT_MODES, CATEGORY_COLORS } from '@/utils/helpers'
import { Plus, Search, Download, Pencil, Trash2, ExternalLink, X, Receipt, Sparkles, Eye } from 'lucide-react'
import { expensesApi } from '@/utils/api'
import toast from 'react-hot-toast'
import { trackEvent } from '@/utils/analytics'

const EMPTY_FORM = { personName: '', amount: '', category: 'Labor', date: '', notes: '', paymentMode: 'Cash', tags: '' }
const CAT_BADGE = { Labor:'labor', Materials:'materials', Equipment:'equipment', Transport:'transport', Permits:'permits', Miscellaneous:'misc' }

export default function ExpensesPage() {
  const { projectId } = useParams()
  const { currentProject, fetchProject } = useProjects()
  const [expenses, setExpenses] = useState([])
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [search, setSearch] = useState('')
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
  const fileInputRef = useRef(null)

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
    setForm({ personName: e.personName, amount: e.amount, category: e.category, date: formatDateInput(e.date), notes: e.notes || '', paymentMode: e.paymentMode, tags: e.tags?.join(', ') || '' })
    setReceipt(null)
    setShowForm(true)
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('projectId', projectId)
      fd.append('personName', form.personName)
      fd.append('amount', form.amount)
      fd.append('category', form.category)
      fd.append('date', form.date)
      fd.append('notes', form.notes)
      fd.append('paymentMode', form.paymentMode)
      fd.append('tags', JSON.stringify(form.tags.split(',').map(t => t.trim()).filter(Boolean)))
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
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save') }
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
                <TableHead className="w-[100px]">Date</TableHead>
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
                  <TableCell className="text-text-secondary text-[13px]">{formatDate(e.date)}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-text-primary">{e.personName}</p>
                    {e.notes && <p className="text-xs text-text-tertiary truncate max-w-[240px]">{e.notes}</p>}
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
              <DialogTitle>{editing ? 'Edit expense' : 'Add expense'}</DialogTitle>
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
              <Input label="Person / Vendor *" placeholder="Ramesh (Mason)" value={form.personName}
                onChange={e => setForm(p => ({ ...p, personName: e.target.value }))} required />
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
              <Input label="Date *" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required />
            </div>
            <Textarea label="Notes (optional)" placeholder="Details about this payment…" value={form.notes}
              onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            <Input label="Tags (comma-separated)" placeholder="sand, bricks, phase-1" value={form.tags}
              onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
            <div>
              <label className="text-sm font-medium text-text-secondary block mb-1.5">Receipt (optional)</label>
              <input type="file" accept="image/*,.pdf" onChange={e => setReceipt(e.target.files[0])}
                className="text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text-primary hover:file:bg-border file:cursor-pointer file:transition-colors" />
              {editing?.receipt?.url && !receipt && (
                <p className="text-xs text-text-tertiary mt-1.5">
                  Existing: <a href={editing.receipt.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">View</a>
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
    </div>
  )
}
