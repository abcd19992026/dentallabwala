/**
 * The standalone "Dentivo Expenses" app is this same build served on its own
 * domain. The domain decides which routes are mounted.
 * (index.html carries the same prefix check for the landing page.)
 */
export const isExpensesApp = window.location.hostname.startsWith('dentivo-expenses')
