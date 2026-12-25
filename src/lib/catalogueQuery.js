import brand from '../data/brand.json'
import { normalisePaging, paginate } from './paging'

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'popular', label: 'Most popular' },
]
export const DEFAULT_SORT = 'newest'

const COMPARATORS = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  popular: (a, b) => b.ratingCount - a.ratingCount,
}

const CATEGORY_NAMES = Object.fromEntries(brand.categories.map(({ slug, name }) => [slug, name]))

function priceBound(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

/** Fills in defaults and discards malformed values, so the functions below can trust their input. */
export function normaliseProductQuery(query = {}) {
  return {
    search: String(query.search ?? '').trim(),
    category: query.category ? String(query.category) : '',
    minPrice: priceBound(query.minPrice),
    maxPrice: priceBound(query.maxPrice),
    inStock: query.inStock === true || query.inStock === 'true',
    sort: Object.hasOwn(COMPARATORS, query.sort ?? '') ? query.sort : DEFAULT_SORT,
    ...normalisePaging(query),
  }
}

function searchableText(product) {
  const categoryName = CATEGORY_NAMES[product.category] ?? ''
  return [product.name, product.shortDescription, categoryName, ...product.tags]
    .join(' ')
    .toLowerCase()
}

/** A word matches when the text contains it, or its singular: "lamps" finds "Arc Desk Lamp". */
function containsWord(text, word) {
  if (text.includes(word)) return true
  const isPlural = word.length > 3 && word.endsWith('s')
  return isPlural && text.includes(word.slice(0, -1))
}

/** Keeps the products that satisfy every filter that is set. Each search word must appear somewhere. */
export function filterProducts(products, { search, category, minPrice, maxPrice, inStock }) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  return products.filter((product) => {
    if (category && product.category !== category) return false
    if (minPrice !== null && product.price < minPrice) return false
    if (maxPrice !== null && product.price > maxPrice) return false
    if (inStock && product.stock <= 0) return false
    if (words.length === 0) return true
    const text = searchableText(product)
    return words.every((word) => containsWord(text, word))
  })
}

/** Returns a sorted copy. Ties keep their catalogue order, because Array.prototype.sort is stable. */
export function sortProducts(products, sort) {
  return [...products].sort(COMPARATORS[sort])
}

/** Filter, sort and paginate in one step: what GET /api/products does on a server. */
export function queryProducts(products, query) {
  const normalised = normaliseProductQuery(query)
  const matching = sortProducts(filterProducts(products, normalised), normalised.sort)
  return paginate(matching, normalised)
}
