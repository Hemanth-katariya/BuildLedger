import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'
import { Spinner, Empty, Badge, Card } from '../components/ui'
import { formatCurrency, formatDate, CATEGORY_COLORS } from '../utils/helpers'
import { Search } from 'lucide-react'
import { vendorsApi, expensesApi } from '../utils/api'
import toast from 'react-hot-toast'

const SkeletonListLoader = () => {
  const skeletonStyle = {
    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
    background: 'linear-gradient(90deg, var(--surface-2) 0%, var(--border) 50%, var(--surface-2) 100%)',
    backgroundSize: '200% 100%',
  }

  return (
    <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{ padding: '12px 16px', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ height: 16, borderRadius: 'var(--radius-sm)', marginBottom: 8, ...skeletonStyle }} />
              <div style={{ height: 12, borderRadius: 'var(--radius-sm)', width: '75%', ...skeletonStyle }} />
            </div>
            <div style={{ height: 16, borderRadius: 'var(--radius-sm)', width: 80, ...skeletonStyle }} />
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
            {[1, 2].map(j => (
              <div key={j} style={{ height: 20, borderRadius: 'var(--radius-sm)', width: 60, ...skeletonStyle }} />
            ))}
          </div>
        </div>
      ))}
      <div style={{ padding: '10px 16px', background: 'var(--surface-2)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ height: 12, borderRadius: 'var(--radius-sm)', width: 100, ...skeletonStyle }} />
        <div style={{ height: 12, borderRadius: 'var(--radius-sm)', width: 80, ...skeletonStyle }} />
      </div>
    </div>
  )
}

const SkeletonDetailLoader = () => {
  const skeletonStyle = {
    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
    background: 'linear-gradient(90deg, var(--surface-2) 0%, var(--border) 50%, var(--surface-2) 100%)',
    backgroundSize: '200% 100%',
  }

  return (
    <Card>
      <div style={{ marginBottom: 18 }}>
        <div style={{ height: 24, borderRadius: 'var(--radius-sm)', marginBottom: 12, width: '40%', ...skeletonStyle }} />
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i}>
              <div style={{ height: 12, borderRadius: 'var(--radius-sm)', marginBottom: 6, width: 60, ...skeletonStyle }} />
              <div style={{ height: 20, borderRadius: 'var(--radius-sm)', width: 100, ...skeletonStyle }} />
            </div>
          ))}
        </div>
      </div>
      <div>
        <div style={{ height: 12, borderRadius: 'var(--radius-sm)', marginBottom: 12, width: 120, ...skeletonStyle }} />
        {[1, 2, 3].map(i => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
            <div style={{ flex: 1 }}>
              <div style={{ height: 13, borderRadius: 'var(--radius-sm)', marginBottom: 6, width: '30%', ...skeletonStyle }} />
              <div style={{ height: 12, borderRadius: 'var(--radius-sm)', width: '20%', ...skeletonStyle }} />
            </div>
            <div style={{ height: 16, borderRadius: 'var(--radius-sm)', width: 120, ...skeletonStyle }} />
          </div>
        ))}
      </div>
    </Card>
  )
}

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
    <div style={{ padding: '28px 32px' }}>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Vendors</h1>
        <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: 3 }}>All persons and vendors you've paid</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Vendor list */}
        <div>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
            <input placeholder="Search vendors…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 32, padding: '7px 10px 7px 32px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)', width: '100%', outline: 'none' }} />
          </div>
          {loading
            ? <SkeletonListLoader />
            : filtered.length === 0
              ? <Empty icon="👷" title="No vendors" subtitle="Add expenses to see vendors here." />
              : (
                <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                  {filtered.map((v, i) => (
                    <div key={v._id} onClick={() => selectVendor(v)}
                      style={{ padding: '12px 16px', cursor: 'pointer', borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none', background: selected?._id === v._id ? 'var(--accent-light)' : 'transparent', transition: 'background 0.1s' }}
                      onMouseEnter={e => { if (selected?._id !== v._id) e.currentTarget.style.background = 'var(--surface-2)' }}
                      onMouseLeave={e => { if (selected?._id !== v._id) e.currentTarget.style.background = 'transparent' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: 600, color: selected?._id === v._id ? 'var(--accent-dark)' : 'var(--text-primary)' }}>{v._id}</p>
                          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: 2 }}>
                            {v.count} payment{v.count !== 1 ? 's' : ''} · Last: {formatDate(v.lastPayment)}
                          </p>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: selected?._id === v._id ? 'var(--accent)' : 'var(--text-primary)' }}>
                          {formatCurrency(v.totalPaid, currency)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                        {v.categories.map(c => {
                          const col = CATEGORY_COLORS[c] || { color: 'var(--text-tertiary)', bg: 'var(--surface-2)' }
                          return <Badge key={c} color={col.color} bg={col.bg}>{c}</Badge>
                        })}
                      </div>
                    </div>
                  ))}
                  <div style={{ padding: '10px 16px', background: 'var(--surface-2)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{filtered.length} vendor{filtered.length !== 1 ? 's' : ''}</span>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{formatCurrency(totalPaid, currency)}</span>
                  </div>
                </div>
              )}
        </div>

        {/* Detail panel */}
        {!selected
          ? <Card style={{ padding: '40px', textAlign: 'center' }}>
              <p style={{ fontSize: '32px', marginBottom: 10 }}>👷</p>
              <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Select a vendor to see their payments</p>
            </Card>
          : (
            <Card>
              <div style={{ marginBottom: 18 }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700 }}>{selected._id}</h2>
                <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Total paid', value: formatCurrency(selected.totalPaid, currency), accent: true },
                    { label: 'Payments', value: selected.count },
                    { label: 'First', value: formatDate(selected.firstPayment) },
                    { label: 'Last', value: formatDate(selected.lastPayment) },
                  ].map(({ label, value, accent }) => (
                    <div key={label}>
                      <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                      <p style={{ fontSize: accent ? '22px' : '14px', fontWeight: accent ? 700 : 500, color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
              {loadingExp
                ? <SkeletonDetailLoader />
                : (
                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Payment history</h3>
                    {vendorExpenses.map((e, i) => {
                      const col = CATEGORY_COLORS[e.category] || { color: 'var(--text-secondary)', bg: 'var(--surface-2)' }
                      return (
                        <div key={e._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < vendorExpenses.length - 1 ? '1px solid var(--border)' : 'none' }}>
                          <div>
                            <p style={{ fontSize: '13px', fontWeight: 500 }}>{formatDate(e.date)}</p>
                            {e.notes && <p style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{e.notes}</p>}
                          </div>
                          <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Badge color={col.color} bg={col.bg}>{e.category}</Badge>
                            <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatCurrency(e.amount, currency)}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
            </Card>
          )}
      </div>
    </div>
  )
}
