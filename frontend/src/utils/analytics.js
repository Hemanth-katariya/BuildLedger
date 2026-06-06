// frontend/src/utils/analytics.js

const GA_ID = 'G-NC7R9EGJGL'  

function gtag(...args) {
  if (typeof window === 'undefined' || !window.gtag) return
  window.gtag(...args)
}

/** Call on every route change */
export function pageView(path) {
  gtag('config', GA_ID, { page_path: path })
}

/**
 * Track any user action.
 * Examples:
 *   trackEvent('sign_up', { method: 'email' })
 *   trackEvent('add_expense', { category: 'Labor', value: 5000 })
 */
export function trackEvent(action, params = {}) {
  gtag('event', action, params)
}