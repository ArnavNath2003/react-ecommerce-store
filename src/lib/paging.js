export const DEFAULT_LIMIT = 12
export const MAX_LIMIT = 50

function positiveInteger(value, fallback) {
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 ? number : fallback
}

/** Page and limit as whole numbers inside the contract's bounds: pages start at 1, limit is 1 to 50. */
export function normalisePaging({ page, limit } = {}) {
  return {
    page: positiveInteger(page, 1),
    limit: Math.min(positiveInteger(limit, DEFAULT_LIMIT), MAX_LIMIT),
  }
}

/** One page of a list, in the list shape of the API contract. */
export function paginate(items, { page, limit }) {
  const start = (page - 1) * limit
  return {
    items: items.slice(start, start + limit),
    page,
    limit,
    total: items.length,
    totalPages: Math.ceil(items.length / limit),
  }
}
