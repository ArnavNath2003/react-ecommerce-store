import brand from '../data/brand.json'

const { locale, code } = brand.currency

const priceFormat = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: code,
  maximumFractionDigits: 0,
})
const dateFormat = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const dateTimeFormat = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** Whole rupees with Indian digit grouping, for example ₹1,299. */
export function formatPrice(amount) {
  return priceFormat.format(amount)
}

/** An ISO date string as, for example, 24 Dec 2026. */
export function formatDate(isoString) {
  return dateFormat.format(new Date(isoString))
}

/** An ISO date string with the time of day, in the visitor's time zone. */
export function formatDateTime(isoString) {
  return dateTimeFormat.format(new Date(isoString))
}

/** "1 item" or "3 items": a count with the right singular or plural noun. */
export function pluralise(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}
