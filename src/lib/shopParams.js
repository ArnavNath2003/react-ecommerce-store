import { DEFAULT_SORT, SORT_OPTIONS } from './catalogueQuery'
import { CATEGORIES } from './categories'

const SORT_VALUES = SORT_OPTIONS.map((option) => option.value)
const CATEGORY_SLUGS = CATEGORIES.map((category) => category.slug)

export const NO_FILTERS = {
  search: '',
  category: '',
  minPrice: null,
  maxPrice: null,
  inStock: false,
  sort: DEFAULT_SORT,
  page: 1,
}

function wholeNumber(value) {
  if (value === null || value.trim() === '') return null
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : null
}

/**
 * Reads the shop filters from the URL query string. Anything missing or malformed falls back
 * to its default, so a hand-edited link can never put the page in a broken state.
 */
export function parseShopParams(searchParams) {
  const sort = searchParams.get('sort')
  const category = searchParams.get('category')
  const page = wholeNumber(searchParams.get('page'))
  return {
    search: (searchParams.get('search') ?? '').trim(),
    category: CATEGORY_SLUGS.includes(category) ? category : '',
    minPrice: wholeNumber(searchParams.get('minPrice')),
    maxPrice: wholeNumber(searchParams.get('maxPrice')),
    inStock: searchParams.get('inStock') === 'true',
    sort: SORT_VALUES.includes(sort) ? sort : DEFAULT_SORT,
    page: page === null || page < 1 ? 1 : page,
  }
}

/** Writes filters back as a query string, leaving defaults out so that links stay short. */
export function buildShopParams(filters) {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.minPrice !== null) params.set('minPrice', String(filters.minPrice))
  if (filters.maxPrice !== null) params.set('maxPrice', String(filters.maxPrice))
  if (filters.inStock) params.set('inStock', 'true')
  if (filters.sort !== DEFAULT_SORT) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

/** A link to the shop with the given filters, for example shopPath({ category: 'desk' }). */
export function shopPath(filters = {}) {
  const query = buildShopParams({ ...NO_FILTERS, ...filters }).toString()
  return query ? `/shop?${query}` : '/shop'
}

/** How many filters narrow the list (sorting and the page number do not). */
export function countActiveFilters({ search, category, minPrice, maxPrice, inStock }) {
  return [search, category, minPrice !== null || maxPrice !== null, inStock].filter(Boolean).length
}
