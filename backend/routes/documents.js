const router = require('express').Router()
const Document = require('../models/Document')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { uploadDocument, deleteFile } = require('../utils/cloudinary')
const { validate, createDocumentSchema } = require('../validators')

// GET /api/v1/documents
// FIX: added pagination (was unbounded). FIX: reuse projectMember middleware.
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const { category, page = 1, limit = 30 } = req.query

  const filter = { project: req.project._id }
  if (category) filter.category = category

  const skip = (parseInt(page) - 1) * parseInt(limit)

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Document.countDocuments(filter),
  ])

  res.json({
    status: 'success',
    documents,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / limit),
  })
}))

// POST /api/v1/documents
router.post('/', protect, projectMember(), uploadDocument.single('file'), catchAsync(async (req, res) =>  {
  if (!req.file) throw new AppError('File is required', 400)

  const { title, description, category, tags } = req.body
  if (!title || !category) throw new AppError('title and category are required', 400)

  const isImage = req.file.mimetype?.startsWith('image/')
  const doc = await Document.create({
    project: req.project._id,
    uploadedBy: req.user._id,
    title,
    description,
    category,
    file: {
      url: req.file.path,
      publicId: req.file.filename,
      filename: req.file.originalname,
      size: req.file.size,
      format: req.file.format || req.file.mimetype?.split('/')[1],
      resourceType: isImage ? 'image' : 'raw',
    },
    tags: tags ? JSON.parse(tags) : [],
  })
  await doc.populate('uploadedBy', 'name email')
  res.status(201).json({ status: 'success', document: doc })
}))

// DELETE /api/v1/documents/:id
// FIX: all requires at top, no inline require inside handler
router.delete('/:id', protect, catchAsync(async (req, res) => {
  const doc = await Document.findById(req.params.id)
  if (!doc) throw new AppError('Document not found', 404)

  // Verify membership against the doc's project
  // (projectId on the document, not the request — can't use the middleware directly)
  const Project = require('../models/Project')
  const project = await Project.findById(doc.project)
  const isMember = project?.members.some((m) => m.user.toString() === req.user._id.toString())
  if (!isMember) throw new AppError('Not a member of this project', 403)

  await deleteFile(doc.file.publicId, doc.file.resourceType)
  await doc.deleteOne()
  res.json({ status: 'success', message: 'Document deleted' })
}))

module.exports = router
