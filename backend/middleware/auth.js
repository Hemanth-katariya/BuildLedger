const jwt = require('jsonwebtoken')
const User = require('../models/User')
const Project = require('../models/Project')
const { AppError, catchAsync } = require('./errorHandler')

const protect = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Not authenticated', 401)
  }
  const token = authHeader.split(' ')[1]
  const decoded = jwt.verify(token, process.env.JWT_SECRET) // throws JsonWebTokenError/TokenExpiredError
  const user = await User.findById(decoded.id).select('-password')
  if (!user) throw new AppError('User no longer exists', 401)
  req.user = user
  next()
})

/**
 * Verifies the request's user is a member of the project identified by
 * req.params.projectId, req.body.projectId, or req.query.projectId.
 * Optionally restricts to specific roles (e.g. ['owner', 'admin']).
 *
 * Sets req.project and req.memberRole for downstream handlers.
 * Has full try/catch — a DB timeout will never hang the request.
 */
const projectMember = (roles = []) => catchAsync(async (req, res, next) => {
  const projectId =
    req.params.projectId ||
    req.body.projectId ||
    req.query.projectId

  if (!projectId) throw new AppError('Project ID is required', 400)

  const project = await Project.findById(projectId)
  if (!project) throw new AppError('Project not found', 404)

  const member = project.members.find(
    (m) => (m.user._id || m.user).toString() === (req.user._id || req.user).toString()
  )
  if (!member) throw new AppError('You are not a member of this project', 403)

  if (roles.length && !roles.includes(member.role)) {
    throw new AppError('You do not have permission for this action', 403)
  }

  req.project = project
  req.memberRole = member.role
  next()
})

module.exports = { protect, projectMember }
