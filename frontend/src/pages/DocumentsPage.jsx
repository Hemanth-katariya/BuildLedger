import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useProjects } from '@/context/ProjectContext'
import {
  Button, Input, Textarea, SelectField, Card, CardContent,
  Badge, Spinner, Empty,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from '@/components/ui'
import { formatDate, DOC_CATEGORIES } from '@/utils/helpers'
import { Plus, ExternalLink, Trash2, Search, Eye } from 'lucide-react'
import { documentsApi } from '@/utils/api'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import { trackEvent } from '@/utils/analytics'

const CAT_ICONS = { 'Floor Plan':'📐', Estimate:'📊', Contract:'📄', Receipt:'🧾', Permit:'📋', Photo:'📷', Suggestion:'💡', Other:'📁' }

export default function DocumentsPage() {
  const { projectId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { currentProject } = useProjects()
  const isViewer = currentProject?.memberRole === 'viewer'
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [catFilter, setCatFilter] = useState('')
  const [search, setSearch] = useState(searchParams.get('search') || '')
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
      if (search) params.search = search
      const res = await documentsApi.list(params)
      setDocs(res.data.documents)
    } catch {
      toast.error('Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchDocs, search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [projectId, catFilter, search]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the URL in sync so a header-search deep link (?search=...) stays shareable.
  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (search) next.set('search', search); else next.delete('search')
    setSearchParams(next, { replace: true })
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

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
    <div className="p-7 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Documents</h1>
          <p className="text-sm text-text-tertiary mt-1">Floor plans, contracts, permits & more</p>
        </div>
        {!isViewer && (
          <Button size="sm" onClick={() => setShowUpload(true)}>
            <Plus size={14} className="mr-1.5" />
            Upload document
          </Button>
        )}
      </div>

      {/* View-only banner */}
      {isViewer && (
        <div className="mb-5 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-accent/8 border border-accent/20 text-sm text-accent">
          <Eye size={15} className="shrink-0" />
          <span>You have <strong>view-only access</strong>. Go to <strong>Settings → Request edit access</strong> to upload or manage documents.</span>
        </div>
      )}

      {/* Search + Category filters */}
      <div className="flex gap-3 mb-6 flex-wrap items-center">
        <div className="relative flex-1 min-w-[200px] max-w-[300px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
          <input
            placeholder="Search documents…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-9 pl-8 pr-3 text-sm rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all duration-200"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <Button
            variant={!catFilter ? 'secondary' : 'ghost'}
            size="sm"
            className="rounded-full text-xs h-7 px-3"
            onClick={() => setCatFilter('')}
          >
            All
          </Button>
          {DOC_CATEGORIES.map(c => (
            <Button
              key={c}
              variant={catFilter === c ? 'secondary' : 'ghost'}
              size="sm"
              className="rounded-full text-xs h-7 px-3"
              onClick={() => setCatFilter(c === catFilter ? '' : c)}
            >
              {CAT_ICONS[c]} {c}
            </Button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading
        ? (
          <div className="flex justify-center py-16">
            <Spinner size={24} />
          </div>
        )
        : filtered.length === 0
          ? (
            <Empty
              icon="📁"
              title="No documents yet"
              subtitle="Upload floor plans, contracts, receipts and other project files."
              action={
                !isViewer && (
                  <Button onClick={() => setShowUpload(true)} size="sm">
                    <Plus size={14} className="mr-1.5" />
                    Upload first document
                  </Button>
                )
              }
            />
          )
          : (
            <div className="flex flex-col gap-7">
              {Object.entries(grouped).map(([cat, items]) => (
                <div key={cat}>
                  <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">
                    {CAT_ICONS[cat]} {cat} ({items.length})
                  </h3>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3.5">
                    {items.map(doc => (
                      <Card key={doc._id} hover className="overflow-hidden group">
                        {doc.file.resourceType === 'image'
                          ? (
                            <div className="h-[140px] overflow-hidden bg-surface-2">
                              <img
                                src={doc.file.url}
                                alt={doc.title}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>
                          )
                          : (
                            <div className="h-[100px] flex items-center justify-center bg-surface-2 text-4xl">
                              {CAT_ICONS[doc.category]}
                            </div>
                          )
                        }
                        <CardContent className="p-3.5">
                          <p className="text-sm font-semibold text-text-primary mb-0.5 truncate">
                            {doc.title}
                          </p>
                          {doc.description && (
                            <p className="text-xs text-text-tertiary mb-1.5 truncate">
                              {doc.description}
                            </p>
                          )}
                          <div className="flex justify-between items-center mt-2">
                            <p className="text-[11px] text-text-tertiary">
                              {formatDate(doc.createdAt)} · {doc.uploadedBy?.name?.split(' ')[0]}
                            </p>
                            <div className="flex gap-2 items-center">
                              <a
                                href={doc.file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-accent hover:text-accent/80 transition-colors"
                              >
                                <ExternalLink size={14} />
                              </a>
                              {!isViewer && (
                                <button
                                  onClick={() => handleDelete(doc._id)}
                                  disabled={deleting === doc._id}
                                  className="text-danger hover:text-danger/80 transition-colors disabled:opacity-50"
                                >
                                  {deleting === doc._id ? <Spinner size={13} /> : <Trash2 size={14} />}
                                </button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload document</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="flex flex-col gap-4">
            <Input
              label="Title *"
              placeholder="Ground floor plan"
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              required
            />
            <SelectField
              label="Category"
              value={form.category}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
            >
              {DOC_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </SelectField>
            <Textarea
              label="Description"
              placeholder="Optional notes about this document"
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={2}
            />
            <Input
              label="Tags (comma-separated)"
              placeholder="ground-floor, structural"
              value={form.tags}
              onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
            />
            <div>
              <label className="text-sm font-medium text-text-secondary block mb-1.5">
                File * (max 25MB)
              </label>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx,.dwg,.dxf"
                onChange={e => setFile(e.target.files[0])}
                required
                className="text-sm text-text-primary file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-surface-2 file:text-text-primary hover:file:bg-accent/10 file:cursor-pointer file:transition-colors"
              />
            </div>
            <DialogFooter className="border-t border-border pt-4">
              <DialogClose asChild>
                <Button variant="ghost" type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" loading={saving}>Upload</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}