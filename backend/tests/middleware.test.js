require('./setup')
const request = require('supertest')
const app = require('../server')
const { createUser, createProject } = require('./helpers')

describe('Auth middleware', () => {
  it('blocks requests with no Authorization header', async () => {
    const res = await request(app).get('/api/v1/projects')
    expect(res.status).toBe(401)
    expect(res.body.message).toMatch(/not authenticated/i)
  })

  it('blocks requests with a malformed token', async () => {
    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', 'Bearer not.a.real.token')
    expect(res.status).toBe(401)
  })

  it('blocks requests with an expired token', async () => {
    const jwt = require('jsonwebtoken')
    const expiredToken = jwt.sign(
      { id: '000000000000000000000001' },
      process.env.JWT_SECRET,
      { expiresIn: '0s' } // already expired
    )
    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${expiredToken}`)
    expect(res.status).toBe(401)
    expect(res.body.message).toMatch(/expired/i)
  })
})

describe('projectMember middleware', () => {
  it('returns 404 for non-existent project ID', async () => {
    const { token } = await createUser()
    const fakeId = '000000000000000000000001'
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${fakeId}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(404)
  })

  it('returns 403 when user is not a project member', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: outsider } = await createUser({ email: 'outsider@example.com', name: 'O' })
    const project = await createProject(owner)

    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${project._id}`)
      .set('Authorization', `Bearer ${outsider}`)
    expect(res.status).toBe(403)
    expect(res.body.message).toMatch(/not a member/i)
  })
})

describe('Global error handler', () => {
  it('returns 404 for unknown routes', async () => {
    const { token } = await createUser()
    const res = await request(app)
      .get('/api/v1/route-that-does-not-exist')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(404)
    expect(res.body.message).toMatch(/not found/i)
  })

  it('never exposes raw error messages in production format', async () => {
    // Use an invalid ObjectId to trigger a CastError — should get a clean message
    const { token } = await createUser()
    const res = await request(app)
      .get('/api/v1/projects/not-a-valid-object-id')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(400)
    expect(res.body.message).not.toMatch(/Cast to ObjectId/)   // raw Mongoose message must not leak
    expect(res.body.message).toMatch(/invalid id/i)
  })
})
