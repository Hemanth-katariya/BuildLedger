const { MongoMemoryServer } = require('mongodb-memory-server')
const mongoose = require('mongoose')

let mongod

// Start in-memory MongoDB once before all tests
beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  const uri = mongod.getUri()
  process.env.MONGODB_URI = uri
  process.env.JWT_SECRET = 'test-secret-key-at-least-16-chars'
  process.env.JWT_EXPIRES_IN = '1h'
  process.env.NODE_ENV = 'test'
  process.env.CLOUDINARY_CLOUD_NAME = 'test'
  process.env.CLOUDINARY_API_KEY = 'test'
  process.env.CLOUDINARY_API_SECRET = 'test'
  process.env.CLIENT_URL = 'http://localhost:5173'
  await mongoose.connect(uri)
})

// Clear all collections between tests
afterEach(async () => {
  const collections = mongoose.connection.collections
  for (const key in collections) {
    await collections[key].deleteMany({})
  }
})

// Tear down after all tests
afterAll(async () => {
  await mongoose.disconnect()
  await mongod.stop()
})
