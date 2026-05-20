require('./setup')
const request = require('supertest')
const app = require('../server')
const { createUser, createProject } = require('./helpers')

describe('POST /api/v1/projects', () => {
  it('creates a project and sets creator as owner', async () => {
    const { token } = await createUser()
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'My House', budget: 1000000, currency: 'INR' })
    expect(res.status).toBe(201)
    expect(res.body.project.name).toBe('My House')
    expect(res.body.project.members[0].role).toBe('owner')
    expect(res.body.project.inviteCode).toHaveLength(8)
  })

  it('rejects missing project name', async () => {
    const { token } = await createUser()
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ budget: 5000 })
    expect(res.status).toBe(400)
  })

  it('rejects unauthenticated request', async () => {
    const res = await request(app).post('/api/v1/projects').send({ name: 'X' })
    expect(res.status).toBe(401)
  })
})

describe('GET /api/v1/projects', () => {
  it('returns only projects the user is a member of', async () => {
    const { token: t1 } = await createUser({ email: 'u1@example.com' })
    const { token: t2 } = await createUser({ email: 'u2@example.com', name: 'User 2' })
    await createProject(t1, { name: 'Project A' })
    await createProject(t2, { name: 'Project B' })

    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${t1}`)
    expect(res.status).toBe(200)
    expect(res.body.projects).toHaveLength(1)
    expect(res.body.projects[0].name).toBe('Project A')
  })

  it('includes totalSpent in results (not N+1)', async () => {
    const { token } = await createUser()
    const project = await createProject(token)

    // Add 2 expenses
    await request(app).post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, personName: 'A', amount: 10000, category: 'Labor', date: new Date() })
    await request(app).post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, personName: 'B', amount: 5000, category: 'Materials', date: new Date() })

    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.projects[0].totalSpent).toBe(15000)
  })
})

describe('POST /api/v1/projects/join', () => {
  it('lets a second user join via invite code', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: joiner } = await createUser({ email: 'joiner@example.com', name: 'Joiner' })
    const project = await createProject(owner)

    const res = await request(app)
      .post('/api/v1/projects/join')
      .set('Authorization', `Bearer ${joiner}`)
      .send({ inviteCode: project.inviteCode })
    expect(res.status).toBe(200)
    expect(res.body.project.members).toHaveLength(2)
  })

  it('rejects invalid invite code', async () => {
    const { token } = await createUser()
    const res = await request(app)
      .post('/api/v1/projects/join')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteCode: 'XXXXXXXX' })
    expect(res.status).toBe(404)
  })

  it('rejects joining a project you already belong to', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const res = await request(app)
      .post('/api/v1/projects/join')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteCode: project.inviteCode })
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/already a member/i)
  })
})

describe('PATCH /api/v1/projects/:projectId/archive', () => {
  it('allows owner to archive project', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const res = await request(app)
      .patch(`/api/v1/projects/${project._id}/archive`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
  })

  it('prevents non-owner from archiving', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: member } = await createUser({ email: 'member@example.com', name: 'M' })
    const project = await createProject(owner)

    await request(app)
      .post('/api/v1/projects/join')
      .set('Authorization', `Bearer ${member}`)
      .send({ inviteCode: project.inviteCode })

    const res = await request(app)
      .patch(`/api/v1/projects/${project._id}/archive`)
      .set('Authorization', `Bearer ${member}`)
    expect(res.status).toBe(403)
  })
})
