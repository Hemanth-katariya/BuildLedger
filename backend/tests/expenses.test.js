require('./setup')
const request = require('supertest')
const app = require('../server')
const { createUser, createProject, createExpense } = require('./helpers')

describe('POST /api/v1/expenses', () => {
  it('creates an expense in a project', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const res = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId: project._id,
        personName: 'Ramesh',
        amount: 25000,
        category: 'Labor',
        date: '2024-03-15',
        paymentMode: 'Cash',
      })
    expect(res.status).toBe(201)
    expect(res.body.expense.amount).toBe(25000)
    expect(res.body.expense.personName).toBe('Ramesh')
  })

  it('rejects invalid category', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const res = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId: project._id,
        personName: 'X',
        amount: 100,
        category: 'INVALID_CATEGORY',
        date: '2024-01-01',
      })
    expect(res.status).toBe(400)
  })

  it('rejects negative amount', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const res = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, personName: 'X', amount: -500, category: 'Labor', date: '2024-01-01' })
    expect(res.status).toBe(400)
  })

  it('blocks non-member from adding expense', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: outsider } = await createUser({ email: 'outsider@example.com', name: 'O' })
    const project = await createProject(owner)

    const res = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${outsider}`)
      .send({ projectId: project._id, personName: 'X', amount: 100, category: 'Labor', date: '2024-01-01' })
    expect(res.status).toBe(403)
  })
})

describe('GET /api/v1/expenses (search + filters)', () => {
  let token, projectId

  beforeEach(async () => {
    const u = await createUser()
    token = u.token
    const p = await createProject(token)
    projectId = p._id

    await createExpense(token, projectId, { personName: 'Ramesh Kumar', category: 'Labor', amount: 10000, date: '2024-01-10' })
    await createExpense(token, projectId, { personName: 'Steel Mart', category: 'Materials', amount: 50000, date: '2024-02-15' })
    await createExpense(token, projectId, { personName: 'Truck Driver', category: 'Transport', amount: 2000, date: '2024-03-01' })
  })

  it('returns all expenses for the project', async () => {
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.expenses).toHaveLength(3)
    expect(res.body.total).toBe(3)
  })

  it('filters by category', async () => {
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}&category=Materials`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.expenses).toHaveLength(1)
    expect(res.body.expenses[0].personName).toBe('Steel Mart')
  })

  it('filters by date range', async () => {
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}&startDate=2024-02-01&endDate=2024-02-28`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.expenses).toHaveLength(1)
    expect(res.body.expenses[0].personName).toBe('Steel Mart')
  })

  it('searches by vendor name', async () => {
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}&search=steel`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.expenses).toHaveLength(1)
    expect(res.body.expenses[0].personName).toBe('Steel Mart')
  })

  it('handles ReDoS-style input without crashing', async () => {
    // A catastrophic backtracking pattern — should be safely escaped and return 0 results
    const evil = 'a(b|b)+c'.repeat(5)
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}&search=${encodeURIComponent(evil)}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.expenses).toHaveLength(0) // escaped, no match — no crash
  })

  it('blocks non-member from reading expenses', async () => {
    const { token: outsider } = await createUser({ email: 'spy@example.com', name: 'Spy' })
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}`)
      .set('Authorization', `Bearer ${outsider}`)
    expect(res.status).toBe(403)
  })

  it('paginates correctly', async () => {
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${projectId}&limit=2&page=1`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.expenses).toHaveLength(2)
    expect(res.body.pages).toBe(2)
  })
})

describe('PATCH /api/v1/expenses/:id', () => {
  it('updates expense fields', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const expense = await createExpense(token, project._id)

    const res = await request(app)
      .patch(`/api/v1/expenses/${expense._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 99999, notes: 'Updated' })
    expect(res.status).toBe(200)
    expect(res.body.expense.amount).toBe(99999)
    expect(res.body.expense.notes).toBe('Updated')
  })
})

describe('DELETE /api/v1/expenses/:id', () => {
  it('deletes an expense', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    const expense = await createExpense(token, project._id)

    const del = await request(app)
      .delete(`/api/v1/expenses/${expense._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(del.status).toBe(200)

    // Confirm it's gone
    const res = await request(app)
      .get(`/api/v1/expenses?projectId=${project._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.expenses).toHaveLength(0)
  })

  it('blocks non-member from deleting', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { token: attacker } = await createUser({ email: 'attacker@example.com', name: 'A' })
    const project = await createProject(owner)
    const expense = await createExpense(owner, project._id)

    const res = await request(app)
      .delete(`/api/v1/expenses/${expense._id}`)
      .set('Authorization', `Bearer ${attacker}`)
    expect(res.status).toBe(403)
  })
})

describe('GET /api/v1/expenses/analytics/:projectId', () => {
  it('returns category totals, monthly breakdown, and top vendors', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    await createExpense(token, project._id, { category: 'Labor', amount: 20000, personName: 'Mason' })
    await createExpense(token, project._id, { category: 'Materials', amount: 80000, personName: 'Steel Mart' })
    await createExpense(token, project._id, { category: 'Labor', amount: 15000, personName: 'Mason' })

    const res = await request(app)
      .get(`/api/v1/expenses/analytics/${project._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)

    const laborTotal = res.body.byCategory.find((c) => c._id === 'Labor')
    expect(laborTotal.total).toBe(35000)

    const topVendor = res.body.byVendor[0]
    expect(topVendor._id).toBe('Steel Mart')
    expect(topVendor.total).toBe(80000)
  })
})

describe('expense approvals and record ownership', () => {
  it('keeps a member expense out of official project totals until it is approved', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { user: memberUser, token: member } = await createUser({ email: 'member@example.com', name: 'Member' })
    const project = await createProject(owner)
    await request(app).post('/api/v1/projects/join').set('Authorization', `Bearer ${member}`)
      .send({ inviteCode: project.inviteCode })
    await request(app).patch(`/api/v1/projects/${project._id}/members/${memberUser._id}/role`)
      .set('Authorization', `Bearer ${owner}`).send({ role: 'member' })

    const created = await request(app).post('/api/v1/expenses').set('Authorization', `Bearer ${member}`)
      .send({ projectId: project._id, personName: 'Pending supplier', amount: 1000, category: 'Materials', date: '2024-01-01' })
    expect(created.status).toBe(201)
    expect(created.body.expense.approvalStatus).toBe('pending')

    let projectDetails = await request(app).get(`/api/v1/projects/${project._id}`).set('Authorization', `Bearer ${owner}`)
    expect(projectDetails.body.project.totalSpent).toBe(0)

    const reviewed = await request(app).patch(`/api/v1/expenses/${created.body.expense._id}/approval`)
      .set('Authorization', `Bearer ${owner}`).send({ approvalStatus: 'approved' })
    expect(reviewed.status).toBe(200)

    projectDetails = await request(app).get(`/api/v1/projects/${project._id}`).set('Authorization', `Bearer ${owner}`)
    expect(projectDetails.body.project.totalSpent).toBe(1000)
  })

  it('prevents a member from editing another member’s expense', async () => {
    const { token: owner } = await createUser({ email: 'owner@example.com' })
    const { user: userA, token: memberA } = await createUser({ email: 'a@example.com', name: 'A' })
    const { user: userB, token: memberB } = await createUser({ email: 'b@example.com', name: 'B' })
    const project = await createProject(owner)
    for (const { u, token } of [{ u: userA, token: memberA }, { u: userB, token: memberB }]) {
      await request(app).post('/api/v1/projects/join').set('Authorization', `Bearer ${token}`)
        .send({ inviteCode: project.inviteCode })
      await request(app).patch(`/api/v1/projects/${project._id}/members/${u._id}/role`)
        .set('Authorization', `Bearer ${owner}`).send({ role: 'member' })
    }
    const expense = await createExpense(memberA, project._id)
    const result = await request(app).patch(`/api/v1/expenses/${expense._id}`)
      .set('Authorization', `Bearer ${memberB}`).send({ notes: 'not allowed' })
    expect(result.status).toBe(403)
  })
})

describe('GET /api/v1/expenses/export/:projectId (CSV injection)', () => {
  it('sanitizes formula-starting cell values', async () => {
    const { token } = await createUser()
    const project = await createProject(token)

    // Vendor name starting with '=' — classic CSV injection vector
    await createExpense(token, project._id, {
      personName: '=HYPERLINK("http://evil.com","Click")',
      amount: 1000, category: 'Labor',
    })

    const res = await request(app)
      .get(`/api/v1/expenses/export/${project._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.text).not.toContain(',=HYPERLINK') // raw formula at cell start must not appear
    expect(res.text).toContain("'=HYPERLINK")     // prefixed with single quote
  })

  it('returns valid CSV with correct headers', async () => {
    const { token } = await createUser()
    const project = await createProject(token)
    await createExpense(token, project._id, { personName: 'Ramesh', amount: 5000, category: 'Labor' })

    const res = await request(app)
      .get(`/api/v1/expenses/export/${project._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
    const lines = res.text.split('\n')
    // First few lines are a CA-friendly metadata block (project, GSTIN, currency, total, export date)
    expect(lines[0]).toMatch(/^Project,/)
    const headerLine = lines.findIndex((l) => l.startsWith('Date,'))
    expect(headerLine).toBeGreaterThan(-1)
    expect(lines[headerLine]).toBe('Date,Person/Vendor,Category,Amount,Payment Mode,Invoice Number,Added By,Notes')
    expect(lines[headerLine + 1]).toContain('Ramesh')
  })
})
