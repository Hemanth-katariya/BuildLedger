// backend/routes/documents.js
const router   = require('express').Router()
const Document = require('../models/Document')
const AuditLog = require('../models/AuditLog')                         // ✅ NEW
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError }   = require('../middleware/errorHandler')
const { uploadDocument, deleteFile } = require('../utils/cloudinary')

const parseTags = (tags) => {
  if (!tags) return []
  try {
    const parsed = JSON.parse(tags)
    if (!Array.isArray(parsed)) throw new Error('not an array')
    return parsed
  } catch {
    throw new AppError('Tags must be a JSON array', 400)
  }
}

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ── GET /api/v1/documents ─────────────────────────────────────────────────────
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const { category, search, page = 1, limit = 30 } = req.query

  // ✅ CHANGED: added deletedAt: null so soft-deleted docs stay hidden
  const filter = { project: req.project._id, deletedAt: null }
  if (category) filter.category = category
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ title: re }, { description: re }, { tags: { $in: [re] } }]
  }

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const [documents, total] = await Promise.all([
    Document.find(filter)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip).limit(parseInt(limit)).lean(),
    Document.countDocuments(filter),
  ])

  res.json({ status: 'success', documents, total, page: parseInt(page), pages: Math.ceil(total / limit) })
}))

// ── POST /api/v1/documents ────────────────────────────────────────────────────
router.post('/', protect, projectMember(), uploadDocument.single('file'), catchAsync(async (req, res) => {
  if (req.memberRole === 'viewer') {
    throw new AppError('Viewers cannot upload documents. Request edit access first.', 403)
  }
  if (!req.file) throw new AppError('File is required', 400)

  const { title, description, category, tags } = req.body
  if (!title || !category) throw new AppError('title and category are required', 400)

  const isImage = req.file.mimetype?.startsWith('image/')
  const doc = await Document.create({
    project:    req.project._id,
    uploadedBy: req.user._id,
    title, description, category,
    file: {
      url:          req.file.path,
      publicId:     req.file.filename,
      filename:     req.file.originalname,
      size:         req.file.size,
      format:       req.file.format || req.file.mimetype?.split('/')[1],
      resourceType: isImage ? 'image' : 'raw',
    },
    tags: parseTags(tags),
  })
  await doc.populate('uploadedBy', 'name email')
  res.status(201).json({ status: 'success', document: doc })
}))

// ── DELETE /api/v1/documents/:id ──────────────────────────────────────────────
// ✅ CHANGED: soft delete + audit log
router.delete('/:id', protect, catchAsync(async (req, res) => {
  const doc = await Document.findById(req.params.id)
  if (!doc) throw new AppError('Document not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(doc.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership) throw new AppError('Not a member of this project', 403)
  if (membership.role === 'viewer') {
    throw new AppError('Viewers cannot delete documents. Request edit access first.', 403)
  }
  const isPrivileged = ['owner', 'admin'].includes(membership.role)
  if (!isPrivileged && doc.uploadedBy.toString() !== req.user._id.toString()) {
    throw new AppError('You can only delete documents you uploaded', 403)
  }

  // Preserve the file during the recovery window.
  await Document.findByIdAndUpdate(req.params.id, { isDeleted: true, deletedAt: new Date() })

  // Write audit log
  await AuditLog.create({
    user:       req.user._id,
    userEmail:  req.user.email,
    action:     'document.delete',
    resource:   'document',
    resourceId: doc._id,
    projectId:  doc.project,
    meta: { title: doc.title, category: doc.category, filename: doc.file.filename },
    ip: req.ip,
  })

  res.json({ status: 'success', message: 'Document deleted' })
}))

module.exports = router
