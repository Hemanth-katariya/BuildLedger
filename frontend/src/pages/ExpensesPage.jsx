import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { Btn, Modal, Input, Select, Textarea, Badge, Spinner, Empty } from '../components/ui'
import { formatCurrency, formatDate, formatDateInput, CATEGORIES, PAYMENT_MODES, CATEGORY_COLORS } from '../utils/helpers'
import { Plus, Search, Download, Pencil, Trash2, ExternalLink, X } from 'lucide-react'
import { expensesApi } from '../utils/api'
import toast from 'react-hot-toast'
import { trackEvent } from '../utils/analytics'                              

const EMPTY_FORM = { personName: '', amount: '', category: 'Labor', date: '', notes: '', paymentMode: 'Cash', tags: '' }

export default function ExpensesPage() {
  const { projectId } = useParams()
  const { currentProject } = useProjects()
  const [expenses, setExpenses] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [receipt, setReceipt] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [deleteTargetId, setDeleteTargetId] = useState(null)

  const fetchExpenses = useCallback(async (p = 1) => {
    setLoading(true)
    try {
      const params = { projectId, page: p, limit: 20 }
      if (search) params.search = search
      if (category) params.category = category
      if (startDate) params.startDate = startDate
      if (endDate) params.endDate = endDate
      const res = await expensesApi.list(params)
      setExpenses(res.data.expenses)
      setTotal(res.data.total)
      setPages(res.data.pages)
      setPage(p)
    } catch { toast.error('Failed to load expenses') }
    finally { setLoading(false) }
  }, [projectId, search, category, startDate, endDate])

  useEffect(() => { fetchExpenses(1) }, [fetchExpenses])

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

  const handleDeleteClick = (id) => {
    setDeleteTargetId(id)
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return
    setDeleting(deleteTargetId)
    try {
      await expensesApi.delete(deleteTargetId)
      toast.success('Deleted')
      trackEvent('delete_expense')
      fetchExpenses(page)
    } catch { toast.error('Failed to delete') }
    finally {
      setDeleting(null)
      setDeleteTargetId(null)
    }
  }

  const handleExport = async () => {
    try {
      const res = await expensesApi.export(projectId)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `expenses.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Export failed') }
  }

  const currency = currentProject?.currency || 'INR'
  const grandTotal = expenses.reduce((s, e) => s + e.amount, 0)

  return (
    <div style={{ padding: '28px 32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Expenses</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: 3 }}>
            {total} entries · {formatCurrency(grandTotal, currency)} shown
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="ghost" icon={<Download size={14} />} size="sm" onClick={handleExport}>Export CSV</Btn>
          <Btn icon={<Plus size={14} />} size="sm" onClick={openAdd}>Add expense</Btn>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input placeholder="Search vendor, notes…" value={search} onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 32, padding: '7px 10px 7px 32px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)', width: '100%', outline: 'none' }} />
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)}
          style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)' }}>
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
          style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)' }} />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
          style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)' }} />
        {(search || category || startDate || endDate) && (
          <button onClick={() => { setSearch(''); setCategory(''); setStartDate(''); setEndDate('') }}
            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
        : expenses.length === 0
          ? <Empty icon="🧾" title="No expenses found" subtitle="Add your first expense or adjust the filters."
              action={<Btn onClick={openAdd} icon={<Plus size={14} />} size="sm">Add expense</Btn>} />
          : (
            <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr 110px 90px 90px 100px 72px', background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', padding: '9px 16px' }}>
                {['Date', 'Vendor / Person', 'Category', 'Mode', 'By', 'Amount', ''].map((h, i) => (
                  <span key={i} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</span>
                ))}
              </div>
              {expenses.map((e, i) => {
                const col = CATEGORY_COLORS[e.category] || { color: 'var(--text-secondary)', bg: 'var(--surface-2)' }
                return (
                  <div key={e._id} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 110px 90px 90px 100px 72px', padding: '11px 16px', borderBottom: i < expenses.length - 1 ? '1px solid var(--border)' : 'none', alignItems: 'center' }}
                    onMouseEnter={el => el.currentTarget.style.background = 'var(--surface-2)'}
                    onMouseLeave={el => el.currentTarget.style.background = 'transparent'}>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{formatDate(e.date)}</span>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: 500 }}>{e.personName}</p>
                      {e.notes && <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 240 }}>{e.notes}</p>}
                    </div>
                    <Badge color={col.color} bg={col.bg}>{e.category}</Badge>
                    <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{e.paymentMode}</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{e.addedBy?.name?.split(' ')[0]}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatCurrency(e.amount, currency)}</span>
                      {e.receipt?.url && (
                        <a href={e.receipt.url} target="_blank" rel="noopener noreferrer" title="View receipt">
                          <ExternalLink size={12} color="var(--accent)" />
                        </a>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button onClick={() => openEdit(e)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 4 }}><Pencil size={13} /></button>
                      <button onClick={() => handleDeleteClick(e._id)} disabled={deleting === e._id} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)', padding: 4 }}>
                        {deleting === e._id ? <Spinner size={13} /> : <Trash2 size={13} />}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

      {/* Pagination */}
      {pages > 1 && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} onClick={() => fetchExpenses(i + 1)}
              style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: page === i + 1 ? 'var(--accent)' : 'var(--surface)', color: page === i + 1 ? '#fff' : 'var(--text-primary)', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      <Modal open={Boolean(deleteTargetId)} onClose={() => setDeleteTargetId(null)} title="Delete expense" width={420}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
            This expense will be removed permanently. Continue?
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Btn variant="ghost" type="button" onClick={() => setDeleteTargetId(null)}>Cancel</Btn>
            <Btn variant="danger" type="button" loading={deleting === deleteTargetId} onClick={handleDeleteConfirm}>Delete</Btn>
          </div>
        </div>
      </Modal>

      {/* Form modal */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit expense' : 'Add expense'} width={560}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Person / Vendor *" placeholder="Ramesh (Mason)" value={form.personName}
              onChange={e => setForm(p => ({ ...p, personName: e.target.value }))} required />
            <Input label="Amount *" type="number" placeholder="25000" value={form.amount}
              onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required min="0.01" step="0.01" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Select label="Category" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </Select>
            <Select label="Payment mode" value={form.paymentMode} onChange={e => setForm(p => ({ ...p, paymentMode: e.target.value }))}>
              {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
            </Select>
            <Input label="Date *" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required />
          </div>
          <Textarea label="Notes (optional)" placeholder="Details about this payment…" value={form.notes}
            onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
          <Input label="Tags (comma-separated)" placeholder="sand, bricks, phase-1" value={form.tags}
            onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Receipt (optional)</label>
            <input type="file" accept="image/*,.pdf" onChange={e => setReceipt(e.target.files[0])} style={{ fontSize: '13px', color: 'var(--text-secondary)' }} />
            {editing?.receipt?.url && !receipt && (
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: 4 }}>
                Existing: <a href={editing.receipt.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>View</a>
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <Btn variant="ghost" type="button" onClick={() => setShowForm(false)}>Cancel</Btn>
            <Btn type="submit" loading={saving}>{editing ? 'Save changes' : 'Add expense'}</Btn>
          </div>
        </form>
      </Modal>
    </div>
  )
}