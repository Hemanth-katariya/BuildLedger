const request = require('supertest')
const app = require('../server')
const User = require('../models/User')
const Project = require('../models/Project')
const Expense = require('../models/Expense')

/**
 * Register a user and return { token, user }
 */
const createUser = async (overrides = {}) => {
  const data = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    ...overrides,
  }
  const res = await request(app).post('/api/v1/auth/register').send(data)
  return { token: res.body.token, user: res.body.user }
}

/**
 * Create a project for the given token and return the project
 */
const createProject = async (token, overrides = {}) => {
  const data = { name: 'Test Project', budget: 500000, currency: 'INR', ...overrides }
  const res = await request(app)
    .post('/api/v1/projects')
    .set('Authorization', `Bearer ${token}`)
    .send(data)
  return res.body.project
}

/**
 * Create an expense in a project and return the expense
 */
const createExpense = async (token, projectId, overrides = {}) => {
  const data = {
    projectId,
    personName: 'Ramesh',
    amount: 5000,
    category: 'Labor',
    date: new Date().toISOString(),
    paymentMode: 'Cash',
    ...overrides,
  }
  const res = await request(app)
    .post('/api/v1/expenses')
    .set('Authorization', `Bearer ${token}`)
    .send(data)
  return res.body.expense
}

module.exports = { createUser, createProject, createExpense }
