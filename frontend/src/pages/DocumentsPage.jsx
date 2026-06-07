import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Btn, Modal, Input, Select, Textarea, Spinner, Empty } from '../components/ui'
import { formatDate, DOC_CATEGORIES } from '../utils/helpers'
import { Plus, ExternalLink, Trash2, Search } from 'lucide-react'
import { documentsApi } from '../utils/api'
import toast from 'react-hot-toast'
import { trackEvent } from '../utils/analytics'

const CAT_ICONS = { 'Floor Plan':'📐', Estimate:'📊', Contract:'📄', Receipt:'🧾', Permit:'📋', Photo:'📷', Suggestion:'💡', Other:'📁' }

export default function DocumentsPage() {
  const { projectId } = useParams()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [catFilter, setCatFilter] = useState('')
  const [search, setSearch] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', category: 'Floor Plan', tags: '' })
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const fetchDocs = async () => {
    setLoading(true)
    try {
      const params = { projectId }
      if (catFilter) params.category = catFilter
      const res = await documentsApi.list(params)
      setDocs(res.data.documents)
    } catch { 
      toast.error('Failed to load documents') 
    } finally { 
      setLoading(false) 
    }
  }

  useEffect(() => { 
    fetchDocs() 
  }, [projectId, catFilter])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return toast.error('Please select a file')
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('projectId', projectId)
      fd.append('title', form.title)
      fd.append('description', form.description)
      fd.append('category', form.category)
      fd.append('tags', JSON.stringify(form.tags.split(',').map(t => t.trim()).filter(Boolean)))
      fd.append('file', file)
      
      await documentsApi.upload(fd)
      toast.success('Document uploaded!')
      
      /* Log custom analytics tracking event upon successful document upload */
      trackEvent('upload_document', { 
        category: form.category 
      })

      setShowUpload(false)
      setForm({ title: '', description: '', category: 'Floor Plan', tags: '' })
      setFile(null)
      fetchDocs()
    } catch (err) { 
      toast.error(err.response?.data?.message || 'Upload failed') 
    } finally { 
      setSaving(false) 
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this document?')) return
    setDeleting(id)
    try {
      await documentsApi.delete(id)
      toast.success('Deleted')
      
      /* Log custom analytics tracking event upon successful document deletion */
      trackEvent('delete_document')

      setDocs(d => d.filter(x => x._id !== id))
    } catch { 
      toast.error('Failed to delete') 
    } finally { 
      setDeleting(null) 
    }
  }

  const filtered = docs.filter(d =>
    !search || d.title.toLowerCase().includes(search.toLowerCase()) || d.description?.toLowerCase().includes(search.toLowerCase())
  )

  const grouped = DOC_CATEGORIES.reduce((acc, cat) => {
    const items = filtered.filter(d => d.category === cat)
    if (items.length) acc[cat] = items
    return acc
  }, {})

  return (
    <div style={{ padding: '28px 32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Documents</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: 3 }}>Floor plans, contracts, permits & more</p>
        </div>
        <Btn icon={<Plus size={14} />} size="sm" onClick={() => setShowUpload(true)}>Upload document</Btn>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 300 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input placeholder="Search documents…" value={search} onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 32, padding: '7px 10px 7px 32px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--surface)', width: '100%', outline: 'none' }} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button onClick={() => setCatFilter('')}
            style={{ padding: '5px 12px', borderRadius: 20, border: '1px solid var(--border)', fontSize: '12px', background: !catFilter ? 'var(--accent)' : 'var(--surface)', color: !catFilter ? '#fff' : 'var(--text-secondary)', cursor: 'pointer' }}>
            All
          </button>
          {DOC_CATEGORIES.map(c => (
            <button key={c} onClick={() => setCatFilter(c === catFilter ? '' : c)}
              style={{ padding: '5px 12px', borderRadius: 20, border: '1px solid var(--border)', fontSize: '12px', background: catFilter === c ? 'var(--accent)' : 'var(--surface)', color: catFilter === c ? '#fff' : 'var(--text-secondary)', cursor: 'pointer' }}>
              {CAT_ICONS[c]} {c}
            </button>
          ))}
        </div>
      </div>

      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner /></div>
        : filtered.length === 0
          ? <Empty icon="📁" title="No documents yet" subtitle="Upload floor plans, contracts, receipts and other project files."
              action={<Btn onClick={() => setShowUpload(true)} icon={<Plus size={14} />} size="sm">Upload first document</Btn>} />
          : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
              {Object.entries(grouped).map(([cat, items]) => (
                <div key={cat}>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
                    {CAT_ICONS[cat]} {cat} ({items.length})
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                    {items.map(doc => (
                      <div key={doc._id} style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                        {doc.file.resourceType === 'image'
                          ? <div style={{ height: 140, overflow: 'hidden', background: 'var(--surface-2)' }}>
                              <img src={doc.file.url} alt={doc.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                          : <div style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-2)', fontSize: 36 }}>{CAT_ICONS[doc.category]}</div>
                        }
                        <div style={{ padding: '12px 14px' }}>
                          <p style={{ fontSize: '14px', fontWeight: 600, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.title}</p>
                          {doc.description && <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.description}</p>}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                            <p style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{formatDate(doc.createdAt)} · {doc.uploadedBy?.name?.split(' ')[0]}</p>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <a href={doc.file.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} color="var(--accent)" /></a>
                              <button onClick={() => handleDelete(doc._id)} disabled={deleting === doc._id}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)' }}>
                                {deleting === doc._id ? <Spinner size={13} /> : <Trash2 size={14} />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload document">
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Title *" placeholder="Ground floor plan" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
          <Select label="Category" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
            {DOC_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </Select>
          <Textarea label="Description" placeholder="Optional notes about this document" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} />
          <Input label="Tags (comma-separated)" placeholder="ground-floor, structural" value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>File * (max 25MB)</label>
            <input type="file" accept="image/*,.pdf,.doc,.docx,.dwg,.dxf" onChange={e => setFile(e.target.files[0])} required style={{ fontSize: '13px' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <Btn variant="ghost" type="button" onClick={() => setShowUpload(false)}>Cancel</Btn>
            <Btn type="submit" loading={saving}>Upload</Btn>
          </div>
        </form>
      </Modal>
    </div>
  )
}