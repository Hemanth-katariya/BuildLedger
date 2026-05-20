require('./setup')
const request = require('supertest')
const app = require('../server')
const { createUser, createProject, createExpense } = require('./helpers')

describe('GET /api/v1/vendors', () => {
  it('returns vendor summaries aggregated from expenses', async () => {
    const { token } = await createUser()
    const project = await createProject(token)

    await createExpense(token, project._id, { personName: 'Ramesh', amount: 10000, category: 'Labor' })
    await createExpense(token, project._id, { personName: 'Ramesh', amount: 8000, category: 'Labor' })
    await createExpense(token, project._id, { personName: 'Steel Mart', amount: 50000, category: 'Materials' })

    const res = await request(app)
      .get(`/api/v1/vendors?projectId=${project._id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.vendors).toHaveLength(2)

    const ramesh = res.body.vendors.find((v) => v._id === 'Ramesh')
    expect(ramesh.totalPaid).toBe(18000)
    expect(ramesh.count).toBe(2)

    // Sorted by totalPaid descending — Steel Mart first
    expect(res.body.vendors[0]._id).toBe('Steel Mart')
  })

  it('blocks non-member from viewing vendors', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: outsider } = await createUser({ email: 'spy@example.com', name: 'S' })
    const project = await createProject(owner)

    const res = await request(app)
      .get(`/api/v1/vendors?projectId=${project._id}`)
      .set('Authorization', `Bearer ${outsider}`)
    expect(res.status).toBe(403)
  })

  it('returns empty array when no expenses exist', async () => {
    const { token } = await createUser()
    const project = await createProject(token)

    const res = await request(app)
      .get(`/api/v1/vendors?projectId=${project._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.vendors).toHaveLength(0)
  })
})
