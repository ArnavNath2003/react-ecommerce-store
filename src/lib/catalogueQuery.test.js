import { describe, expect, it } from 'vitest'
import catalogue from '../data/catalogue.json'
import {
  filterProducts,
  normaliseProductQuery,
  queryProducts,
  sortProducts,
} from './catalogueQuery'

const names = (products) => products.map((product) => product.name)
const filter = (query) => filterProducts(catalogue, normaliseProductQuery(query))

describe('filterProducts', () => {
  it('returns everything when no filter is set', () => {
    expect(filter({})).toHaveLength(24)
  })

  it('filters by category', () => {
    const plants = filter({ category: 'plants' })
    expect(plants).toHaveLength(6)
    expect(plants.every((product) => product.category === 'plants')).toBe(true)
  })

  it('returns nothing for a category that does not exist', () => {
    expect(filter({ category: 'furniture' })).toEqual([])
  })

  it('searches names without regard to letter case', () => {
    expect(names(filter({ search: 'CACTUS' }))).toEqual(['Desert Cactus'])
  })

  it('searches short descriptions and tags too', () => {
    expect(names(filter({ search: 'low-light' }))).toEqual([
      'Snake Plant',
      'Trailing Money Plant',
      'Peace Lily',
    ])
    expect(names(filter({ search: 'working day' }))).toEqual(['Steel Water Bottle'])
  })

  it('searches category names, so a category word finds the whole category', () => {
    expect(filter({ search: 'stationery' })).toHaveLength(4)
    expect(names(filter({ search: 'mug' }))).toEqual([
      'Stoneware Mug',
      'Speckled Mug',
      'Steel Water Bottle', // sold under "Mugs & Bottles"
    ])
  })

  it('accepts a plural for a singular word', () => {
    expect(names(filter({ search: 'lamps' }))).toEqual(['Arc Desk Lamp', 'Task Lamp Terracotta'])
    expect(names(filter({ search: 'notebooks' }))).toEqual(['Dot Grid Notebook'])
  })

  it('needs every search word to match', () => {
    expect(names(filter({ search: 'desk lamp' }))).toEqual([
      'Arc Desk Lamp',
      'Task Lamp Terracotta',
    ])
    expect(names(filter({ search: 'arc lamp' }))).toEqual(['Arc Desk Lamp'])
    expect(filter({ search: 'lamp notebook' })).toEqual([])
  })

  it('keeps prices inside the range, bounds included', () => {
    const inRange = filter({ minPrice: 399, maxPrice: 449 })
    expect(inRange.length).toBeGreaterThan(0)
    expect(inRange.every((product) => product.price >= 399 && product.price <= 449)).toBe(true)
    expect(names(inRange)).toContain('Jade Succulent Bowl') // exactly 399
    expect(names(inRange)).toContain('Stoneware Mug') // exactly 449
  })

  it('accepts a range with only one bound', () => {
    expect(filter({ minPrice: 1500 }).every((product) => product.price >= 1500)).toBe(true)
    expect(names(filter({ maxPrice: 249 }))).toEqual(['Classic Terracotta Pot'])
  })

  it('leaves out products with no stock when asked to', () => {
    expect(names(filter({ category: 'plants' }))).toContain('Peace Lily')
    expect(names(filter({ category: 'plants', inStock: true }))).not.toContain('Peace Lily')
    expect(filter({ inStock: true })).toHaveLength(23)
  })

  it('combines filters', () => {
    expect(names(filter({ category: 'desk', maxPrice: 900, search: 'mat' }))).toEqual([
      'Cork Desk Mat',
    ])
  })
})

describe('sortProducts', () => {
  const plants = filter({ category: 'plants' })

  it('sorts by newest first', () => {
    expect(names(sortProducts(plants, 'newest'))).toEqual([
      'Monstera Deliciosa',
      'Jade Succulent Bowl',
      'Snake Plant',
      'Desert Cactus',
      'Trailing Money Plant',
      'Peace Lily',
    ])
  })

  it('sorts by price, low to high and high to low', () => {
    const ascending = sortProducts(plants, 'price-asc').map((product) => product.price)
    expect(ascending).toEqual([349, 399, 479, 549, 629, 899])
    const descending = sortProducts(plants, 'price-desc').map((product) => product.price)
    expect(descending).toEqual([899, 629, 549, 479, 399, 349])
  })

  it('sorts by rating, breaking ties with the number of ratings', () => {
    const sorted = sortProducts(catalogue, 'rating')
    expect(names(sorted).slice(0, 2)).toEqual(['Dot Grid Notebook', 'Trailing Money Plant']) // both 4.8
    expect(sorted.at(-1).rating).toBe(4.3)
  })

  it('sorts by popularity, which is the number of ratings', () => {
    expect(names(sortProducts(catalogue, 'popular')).slice(0, 3)).toEqual([
      'Dot Grid Notebook',
      'Trailing Money Plant',
      'Stoneware Mug',
    ])
  })

  it('does not change the list it was given', () => {
    const before = names(catalogue)
    sortProducts(catalogue, 'price-desc')
    expect(names(catalogue)).toEqual(before)
  })
})

describe('normaliseProductQuery', () => {
  it('fills in the defaults', () => {
    expect(normaliseProductQuery()).toEqual({
      search: '',
      category: '',
      minPrice: null,
      maxPrice: null,
      inStock: false,
      sort: 'newest',
      page: 1,
      limit: 12,
    })
  })

  it('replaces malformed values with defaults and caps the limit at 50', () => {
    const query = normaliseProductQuery({
      sort: 'constructor',
      page: 0,
      limit: 500,
      minPrice: 'cheap',
      maxPrice: -5,
    })
    expect(query).toMatchObject({
      sort: 'newest',
      page: 1,
      limit: 50,
      minPrice: null,
      maxPrice: null,
    })
  })

  it('reads numbers and "true" from query-string text', () => {
    const query = normaliseProductQuery({ page: '2', limit: '6', minPrice: '300', inStock: 'true' })
    expect(query).toMatchObject({ page: 2, limit: 6, minPrice: 300, inStock: true })
  })
})

describe('queryProducts', () => {
  it('answers in the list shape of the API contract', () => {
    const result = queryProducts(catalogue, {})
    expect(Object.keys(result)).toEqual(['items', 'page', 'limit', 'total', 'totalPages'])
    expect(result).toMatchObject({ page: 1, limit: 12, total: 24, totalPages: 2 })
    expect(result.items).toHaveLength(12)
  })

  it('pages through the sorted list without repeating or skipping products', () => {
    const first = queryProducts(catalogue, { sort: 'price-asc', page: 1 })
    const second = queryProducts(catalogue, { sort: 'price-asc', page: 2 })
    const prices = [...first.items, ...second.items].map((product) => product.price)
    expect(prices).toHaveLength(24)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(new Set([...first.items, ...second.items].map((product) => product.id)).size).toBe(24)
  })

  it('returns an empty page beyond the last one, with the totals still correct', () => {
    expect(queryProducts(catalogue, { page: 9 })).toMatchObject({
      items: [],
      page: 9,
      total: 24,
      totalPages: 2,
    })
  })

  it('reports zero pages when nothing matches', () => {
    expect(queryProducts(catalogue, { search: 'umbrella' })).toMatchObject({
      items: [],
      total: 0,
      totalPages: 0,
    })
  })

  it('filters before it paginates', () => {
    const result = queryProducts(catalogue, { category: 'stationery', limit: 3 })
    expect(result).toMatchObject({ total: 4, totalPages: 2 })
    expect(result.items).toHaveLength(3)
  })
})
