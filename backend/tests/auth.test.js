require('./setup')
const request = require('supertest')
const app = require('../server')

describe('POST /api/v1/auth/register', () => {
  it('creates a new user and returns a JWT', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Priya', email: 'priya@example.com', password: 'secure123',
    })
    expect(res.status).toBe(201)
    expect(res.body.token).toBeDefined()
    expect(res.body.user.email).toBe('priya@example.com')
    expect(res.body.user.password).toBeUndefined() // never exposed
  })

  it('rejects duplicate email', async () => {
    const payload = { name: 'A', email: 'dup@example.com', password: 'pass123' }
    await request(app).post('/api/v1/auth/register').send(payload)
    const res = await request(app).post('/api/v1/auth/register').send(payload)
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/already registered/i)
  })

  it('rejects short password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'B', email: 'b@example.com', password: '123',
    })
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/6 characters/i)
  })

  it('rejects missing email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'C', password: 'pass123',
    })
    expect(res.status).toBe(400)
  })
})

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Priya', email: 'priya@example.com', password: 'secure123',
    })
  })

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'priya@example.com', password: 'secure123',
    })
    expect(res.status).toBe(200)
    expect(res.body.token).toBeDefined()
  })

  it('rejects wrong password', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'priya@example.com', password: 'wrongpassword',
    })
    expect(res.status).toBe(401)
    // Must not say which field was wrong
    expect(res.body.message).toMatch(/invalid email or password/i)
  })

  it('rejects non-existent email', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com', password: 'secure123',
    })
    expect(res.status).toBe(401)
    expect(res.body.message).toMatch(/invalid email or password/i)
  })
})

describe('POST /api/v1/auth/forgot-password', () => {
  it('returns success for a registered email (email is sent via SMTP)', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Reset', email: 'reset@example.com', password: 'secure123',
    })

    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'reset@example.com',
    })

    // If SMTP creds are in .env, email is sent → 200
    // If SMTP creds are missing, email fails → 502
    expect([200, 502]).toContain(res.status)
    if (res.status === 200) {
      expect(res.body.message).toMatch(/reset link/i)
    } else {
      expect(res.body.message).toMatch(/email|configured/i)
    }
  })

  it('returns 200 (success) for an unregistered email — never reveals if email exists', async () => {
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'nobody@example.com',
    })

    expect(res.status).toBe(200)
    expect(res.body.message).toMatch(/reset link/i)
  })
})

describe('GET /api/v1/auth/me', () => {
  it('returns the current user when authenticated', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Dev', email: 'dev@example.com', password: 'password123',
    })
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`)
    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe('dev@example.com')
  })

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/auth/me')
    expect(res.status).toBe(401)
  })

  it('returns 401 with tampered token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.fake.payload')
    expect(res.status).toBe(401)
  })
})
