// backend/utils/recurringJob.js
// Runs once a day: finds active recurring-expense templates whose nextRunDate
// has arrived, materializes each into a real Expense record, and advances
// nextRunDate to the following occurrence.
const cron = require('node-cron')
const RecurringExpense = require('../models/RecurringExpense')
const Expense = require('../models/Expense')
const logger = require('./logger')
const { computeNextRunDate } = require('./recurring')

const runDueRecurringExpenses = async () => {
  const due = await RecurringExpense.find({ active: true, nextRunDate: { $lte: new Date() } })
  if (!due.length) return

  for (const template of due) {
    try {
      await Expense.create({
        project: template.project,
        addedBy: template.createdBy,
        personName: template.personName,
        amount: template.amount,
        category: template.category,
        date: new Date(),
        notes: template.notes ? `${template.notes} (recurring)` : 'Recurring expense',
        paymentMode: template.paymentMode,
        tags: ['recurring'],
        approvalStatus: 'approved',
      })

      template.lastRunAt = new Date()
      template.nextRunDate = computeNextRunDate(template.frequency, template.dayOfPeriod, new Date())
      await template.save()

      logger.info({ templateId: template._id, project: template.project }, 'Recurring expense materialized')
    } catch (err) {
      logger.error({ err, templateId: template._id }, 'Failed to materialize recurring expense')
    }
  }
}

/**
 * Schedules the daily check. Call once at server startup.
 * Runs at 06:00 server time every day; also runs once immediately on boot
 * so nothing is missed if the server was down when a run was due.
 */
const startRecurringExpenseJob = () => {
  runDueRecurringExpenses().catch((err) => logger.error({ err }, 'Initial recurring expense run failed'))
  cron.schedule('0 6 * * *', () => {
    runDueRecurringExpenses().catch((err) => logger.error({ err }, 'Scheduled recurring expense run failed'))
  })
}

module.exports = { startRecurringExpenseJob, runDueRecurringExpenses }
