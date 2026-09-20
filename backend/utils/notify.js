// backend/utils/notify.js
// Small helper to create in-app notifications without cluttering route handlers.
// Always fire-and-forget from the caller's perspective — a notification failure
// must never break the underlying action (approving an expense, joining a project, etc).
const Notification = require('../models/Notification')
const logger = require('./logger')

/**
 * Creates one notification. Safe to call without awaiting.
 */
const notify = async ({ user, project, type, message, link }) => {
  try {
    await Notification.create({ user, project, type, message, link })
  } catch (err) {
    logger.warn({ err, type, user }, 'Failed to create notification')
  }
}

/**
 * Creates the same notification for multiple recipients (e.g. every owner/admin).
 */
const notifyMany = async (userIds, { project, type, message, link }) => {
  const unique = [...new Set(userIds.map(String))]
  await Promise.all(unique.map((user) => notify({ user, project, type, message, link })))
}

module.exports = { notify, notifyMany }
