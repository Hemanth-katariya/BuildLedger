// backend/utils/recurring.js
// Shared date math for recurring expense templates so the create route and
// the daily job agree on how "next run" is computed.

/**
 * Returns the next occurrence strictly after `from` for the given frequency.
 * - monthly: same dayOfPeriod (1-28) next month if already passed this month
 * - weekly: same dayOfPeriod (0=Sun..6=Sat) next week if already passed this week
 */
const computeNextRunDate = (frequency, dayOfPeriod, from = new Date()) => {
  const base = new Date(from)
  base.setHours(9, 0, 0, 0) // run mid-morning so timezone drift never skips a day

  if (frequency === 'weekly') {
    const currentDay = base.getDay()
    let diff = dayOfPeriod - currentDay
    if (diff <= 0) diff += 7
    base.setDate(base.getDate() + diff)
    return base
  }

  // monthly
  const next = new Date(base.getFullYear(), base.getMonth(), dayOfPeriod, 9, 0, 0, 0)
  if (next <= from) next.setMonth(next.getMonth() + 1)
  return next
}

module.exports = { computeNextRunDate }
