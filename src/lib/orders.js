import brand from '../data/brand.json'

const { rules } = brand

export const STATUS_LABELS = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

/** The statuses an order passes through when nothing goes wrong: placed, packed, shipped, delivered. */
const FULFILMENT_PATH = rules.orderStatuses.filter((status) => status !== 'cancelled')

/** Order numbers look like LL-000123. */
export function formatOrderNumber(sequence) {
  return `LL-${String(sequence).padStart(6, '0')}`
}

/** Whether the shop's status rules still allow this order to be cancelled. */
export function canCancel(order) {
  return rules.statusTransitions[order.status]?.includes('cancelled') ?? false
}

/**
 * The steps to draw in an order's timeline. Each step has a status, the time it was reached
 * (or null) and a state: 'done', 'current', 'upcoming' or 'cancelled'. A cancelled order shows
 * the steps it reached and then stops at "Cancelled".
 */
export function orderTimeline(order) {
  const reachedAt = Object.fromEntries(order.statusHistory.map(({ status, at }) => [status, at]))

  if (order.status === 'cancelled') {
    const reached = FULFILMENT_PATH.filter((status) => status in reachedAt)
    return [
      ...reached.map((status) => ({ status, at: reachedAt[status], state: 'done' })),
      { status: 'cancelled', at: reachedAt.cancelled ?? null, state: 'cancelled' },
    ]
  }

  const currentIndex = FULFILMENT_PATH.indexOf(order.status)
  return FULFILMENT_PATH.map((status, index) => ({
    status,
    at: reachedAt[status] ?? null,
    state: index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming',
  }))
}
