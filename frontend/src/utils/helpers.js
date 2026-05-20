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

export const CATEGORIES = ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous']
export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other']
export const DOC_CATEGORIES = ['Floor Plan', 'Estimate', 'Contract', 'Receipt', 'Permit', 'Photo', 'Suggestion', 'Other']

export const CATEGORY_COLORS = {
  Labor:         { color: 'var(--cat-labor)',     bg: 'var(--cat-labor-bg)' },
  Materials:     { color: 'var(--cat-materials)', bg: 'var(--cat-materials-bg)' },
  Equipment:     { color: 'var(--cat-equipment)', bg: 'var(--cat-equipment-bg)' },
  Transport:     { color: 'var(--cat-transport)', bg: 'var(--cat-transport-bg)' },
  Permits:       { color: 'var(--cat-permits)',   bg: 'var(--cat-permits-bg)' },
  Miscellaneous: { color: 'var(--cat-misc)',      bg: 'var(--cat-misc-bg)' },
}

export const CHART_COLORS = ['#c8793a','#7c5cbf','#2d7a4f','#2563a8','#b45309','#9d9890']
export const getInitials = (name = '') => name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
