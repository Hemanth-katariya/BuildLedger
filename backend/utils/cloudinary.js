const cloudinary = require('cloudinary').v2
const multer = require('multer')
const { CloudinaryStorage } = require('multer-storage-cloudinary')
const logger = require('./logger')

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const receiptStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'construction-tracker/receipts',
    allowed_formats: ['jpg', 'jpeg', 'png', 'pdf', 'webp'],
    resource_type: 'auto',
  },
})

const documentStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: 'construction-tracker/documents',
    allowed_formats: ['jpg', 'jpeg', 'png', 'pdf', 'dwg', 'dxf', 'webp', 'doc', 'docx'],
    resource_type: file.mimetype.startsWith('image/') ? 'image' : 'raw',
  }),
})

const uploadReceipt = multer({ storage: receiptStorage, limits: { fileSize: 10 * 1024 * 1024 } })
const uploadDocument = multer({ storage: documentStorage, limits: { fileSize: 25 * 1024 * 1024 } })

const deleteFile = async (publicId, resourceType = 'image') => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
  } catch (err) {
    logger.warn({ err, publicId }, 'Cloudinary delete failed — orphaned file may exist')
  }
}

module.exports = { cloudinary, uploadReceipt, uploadDocument, deleteFile }
