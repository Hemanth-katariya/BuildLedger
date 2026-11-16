export const formatCurrency = (amount, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)

export const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const formatDateInput = (date) => {
  if (!date) return ''
  return new Date(date).toISOString().split('T')[0]
}

export const formatDateTime = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  return `${dateStr}, ${timeStr}`
}

export const formatRecordedAt = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  const timeStr = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
  return `${dateStr}, ${timeStr}`
}

export const CATEGORIES = ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous']
export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other']
export const DOC_CATEGORIES = ['Floor Plan', 'Estimate', 'Contract', 'Receipt', 'Permit', 'Photo', 'Suggestion', 'Other']

export const CATEGORY_COLORS = {
  Labor:         { color: '#a78bfa', bg: 'rgba(139, 92, 246, 0.15)' },
  Materials:     { color: '#34d399', bg: 'rgba(16, 185, 129, 0.15)' },
  Equipment:     { color: '#60a5fa', bg: 'rgba(59, 130, 246, 0.15)' },
  Transport:     { color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.15)' },
  Permits:       { color: '#f87171', bg: 'rgba(239, 68, 68, 0.15)' },
  Miscellaneous: { color: '#9ca3af', bg: 'rgba(107, 114, 128, 0.15)' },
}

export const CHART_COLORS = ['#a78bfa', '#34d399', '#60a5fa', '#fbbf24', '#f87171', '#9ca3af', '#f59e0b', '#ec4899']
export const getInitials = (name = '') => name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
