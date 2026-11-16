// frontend/src/utils/offlineQueue.js
//
// Construction sites often have poor or no signal. This queues plain
// (no-receipt-file) expense submissions in localStorage when the network is
// unavailable, and flushes them automatically once connectivity returns.
//
// Scope: receipts (File objects) can't be serialized into localStorage without
// IndexedDB, so an expense with an attached receipt is NOT queued offline —
// the caller should surface that limitation instead of silently dropping it.
import { expensesApi } from './api'

const STORAGE_KEY = 'buildledger_offline_expenses'

const readQueue = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const writeQueue = (queue) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue))
  } catch {
    // Storage full/unavailable — nothing more we can do here.
  }
}

/** True when the browser reports no network connection. */
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

/**
 * True when an error looks like "the request never reached the server"
 * (offline, DNS failure, timeout) rather than a real 4xx/5xx from the API.
 */
export const isNetworkError = (err) => !err?.response

export const queueExpense = (projectId, fields) => {
  const queue = readQueue()
  queue.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, projectId, fields, queuedAt: Date.now() })
  writeQueue(queue)
  return queue.length
}

export const pendingCount = (projectId) =>
  readQueue().filter((item) => !projectId || item.projectId === projectId).length

export const getQueue = () => readQueue()

/**
 * Attempts to submit every queued expense. Entries that still fail (still
 * offline) are kept; entries that succeed or are rejected by the server
 * (e.g. validation) are removed so the queue never grows unbounded.
 */
export const flushQueue = async ({ onSuccess } = {}) => {
  const queue = readQueue()
  if (queue.length === 0) return { synced: 0, remaining: 0 }

  const remaining = []
  let synced = 0
  let hitRateLimit = false

  for (const item of queue) {
    if (hitRateLimit) {
      remaining.push(item)
      continue
    }

    try {
      const fd = new FormData()
      fd.append('projectId', item.projectId)
      Object.entries(item.fields).forEach(([key, value]) => fd.append(key, value))
      await expensesApi.create(fd)
      synced += 1
      onSuccess?.(item)
    } catch (err) {
      if (err.response?.status === 429) {
        // Rate limited — preserve this item and remaining queue to retry later
        hitRateLimit = true
        remaining.push(item)
      } else if (isNetworkError(err)) {
        remaining.push(item) // still offline — keep for next attempt
      }
      // else: server rejected it outright (e.g. bad data) — drop it, nothing more to retry
    }
  }

  writeQueue(remaining)
  return { synced, remaining: remaining.length }
}
