import { describe, expect, it } from 'vitest'
import {
  NO_FILTERS,
  buildShopParams,
  countActiveFilters,
  parseShopParams,
  shopPath,
} from './shopParams'

const parse = (query) => parseShopParams(new URLSearchParams(query))

describe('parseShopParams', () => {
  it('gives the defaults for an empty query string', () => {
    expect(parse('')).toEqual(NO_FILTERS)
  })

  it('reads every filter', () => {
    expect(
      parse(
        'search=desk+lamp&category=desk&minPrice=500&maxPrice=2000&inStock=true&sort=price-desc&page=2',
      ),
    ).toEqual({
      search: 'desk lamp',
      category: 'desk',
      minPrice: 500,
      maxPrice: 2000,
      inStock: true,
      sort: 'price-desc',
      page: 2,
    })
  })

  it('falls back to defaults for malformed values', () => {
    expect(parse('sort=cheapest&page=0&minPrice=abc&maxPrice=-1&inStock=yes')).toEqual(NO_FILTERS)
    expect(parse('category=umbrellas').category).toBe('')
    expect(parse('page=1.5').page).toBe(1)
    expect(parse('page=-3').page).toBe(1)
  })

  it('trims the search term', () => {
    expect(parse('search=++mug++').search).toBe('mug')
  })
})

describe('buildShopParams', () => {
  it('writes nothing for the default view', () => {
    expect(buildShopParams(NO_FILTERS).toString()).toBe('')
  })

  it('writes only what differs from the defaults', () => {
    const params = buildShopParams({ ...NO_FILTERS, category: 'plants', inStock: true })
    expect(params.toString()).toBe('category=plants&inStock=true')
  })

  it('keeps a minimum price of zero', () => {
    expect(buildShopParams({ ...NO_FILTERS, minPrice: 0 }).toString()).toBe('minPrice=0')
  })

  it('round-trips through parseShopParams', () => {
    const filters = {
      search: 'pen & paper',
      category: 'stationery',
      minPrice: 100,
      maxPrice: 400,
      inStock: true,
      sort: 'rating',
      page: 3,
    }
    expect(parseShopParams(buildShopParams(filters))).toEqual(filters)
  })
})

describe('shopPath', () => {
  it('links to the plain shop without filters', () => {
    expect(shopPath()).toBe('/shop')
  })

  it('links to a filtered view', () => {
    expect(shopPath({ category: 'mugs-bottles' })).toBe('/shop?category=mugs-bottles')
    expect(shopPath({ search: 'pot', page: 2 })).toBe('/shop?search=pot&page=2')
  })
})

describe('countActiveFilters', () => {
  it('counts the search, the category, the price range as one, and the stock switch', () => {
    expect(countActiveFilters(NO_FILTERS)).toBe(0)
    expect(countActiveFilters({ ...NO_FILTERS, minPrice: 100, maxPrice: 500 })).toBe(1)
    expect(
      countActiveFilters({
        ...NO_FILTERS,
        search: 'pot',
        category: 'plants',
        maxPrice: 500,
        inStock: true,
      }),
    ).toBe(4)
  })

  it('does not count sorting or the page number', () => {
    expect(countActiveFilters({ ...NO_FILTERS, sort: 'rating', page: 2 })).toBe(0)
  })
})
