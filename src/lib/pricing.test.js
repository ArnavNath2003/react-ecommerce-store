import { describe, expect, it } from 'vitest'
import catalogue from '../data/catalogue.json'
import {
  cartTotals,
  discountPercent,
  findCoupon,
  purchaseLimit,
  quantityLimitNote,
  stockState,
} from './pricing'

const bySlug = (slug) => catalogue.find((product) => product.slug === slug)
const snakePlant = bySlug('snake-plant') // ₹549, compare at ₹649, 34 in stock
const cactus = bySlug('desert-cactus') // ₹349, 3 in stock
const peaceLily = bySlug('peace-lily') // out of stock
const speckledMug = bySlug('speckled-mug') // exactly 5 in stock
const lamp = bySlug('arc-desk-lamp') // ₹1,899

const line = (product, quantity) => ({ product, quantity })

describe('cartTotals', () => {
  it('charges nothing for an empty cart', () => {
    expect(cartTotals([])).toEqual({
      itemCount: 0,
      subtotal: 0,
      discount: 0,
      couponCode: null,
      shipping: 0,
      total: 0,
      amountToFreeShipping: 0,
    })
  })

  it('adds the shipping fee below the free-shipping mark', () => {
    const totals = cartTotals([line(snakePlant, 1)])
    expect(totals.subtotal).toBe(549)
    expect(totals.shipping).toBe(79)
    expect(totals.total).toBe(628)
    expect(totals.amountToFreeShipping).toBe(450)
  })

  it('ships free when the subtotal is exactly at the mark', () => {
    const felt = bySlug('felt-desk-mat') // ₹999
    const totals = cartTotals([line(felt, 1)])
    expect(totals.subtotal).toBe(999)
    expect(totals.shipping).toBe(0)
    expect(totals.total).toBe(999)
    expect(totals.amountToFreeShipping).toBe(0)
  })

  it('sums several lines and counts every unit', () => {
    const totals = cartTotals([line(snakePlant, 2), line(cactus, 3)])
    expect(totals.itemCount).toBe(5)
    expect(totals.subtotal).toBe(2 * 549 + 3 * 349)
    expect(totals.shipping).toBe(0)
  })

  it('takes 10% off with WELCOME10, rounded to a whole rupee', () => {
    const totals = cartTotals([line(snakePlant, 1)], 'WELCOME10')
    expect(totals.discount).toBe(55) // 54.9 rounds up
    expect(totals.couponCode).toBe('WELCOME10')
    expect(totals.total).toBe(549 - 55 + 79)
  })

  it('decides on shipping after the discount, so a coupon can bring the fee back', () => {
    const withoutCoupon = cartTotals([line(snakePlant, 2)])
    expect(withoutCoupon.subtotal).toBe(1098)
    expect(withoutCoupon.shipping).toBe(0)

    const withCoupon = cartTotals([line(snakePlant, 2)], 'WELCOME10')
    expect(withCoupon.discount).toBe(110)
    expect(withCoupon.shipping).toBe(79) // 988 is under 999
    expect(withCoupon.total).toBe(1098 - 110 + 79)
    expect(withCoupon.amountToFreeShipping).toBe(11)
  })

  it('keeps free shipping when the discounted amount still reaches the mark', () => {
    const totals = cartTotals([line(lamp, 1)], 'WELCOME10')
    expect(totals.discount).toBe(190)
    expect(totals.shipping).toBe(0)
    expect(totals.total).toBe(1709)
  })

  it('ignores a coupon code the shop does not know', () => {
    const totals = cartTotals([line(snakePlant, 1)], 'FREESTUFF')
    expect(totals.discount).toBe(0)
    expect(totals.couponCode).toBeNull()
  })
})

describe('findCoupon', () => {
  it('accepts the code in any letter case and with spaces around it', () => {
    expect(findCoupon('  welcome10 ')).toMatchObject({ code: 'WELCOME10', value: 10 })
  })

  it('returns null for unknown or missing codes', () => {
    expect(findCoupon('WELCOME20')).toBeNull()
    expect(findCoupon('')).toBeNull()
    expect(findCoupon(null)).toBeNull()
  })
})

describe('purchaseLimit', () => {
  it('is the stock when fewer than ten are left', () => {
    expect(purchaseLimit(cactus)).toBe(3)
  })

  it('is capped at ten per item', () => {
    expect(purchaseLimit(snakePlant)).toBe(10)
  })

  it('is zero for a product that is out of stock', () => {
    expect(purchaseLimit(peaceLily)).toBe(0)
  })
})

describe('quantityLimitNote', () => {
  it('says nothing while more can be added', () => {
    expect(quantityLimitNote(snakePlant, 9)).toBeNull()
  })

  it('names the stock when the stock is the limit', () => {
    expect(quantityLimitNote(cactus, 3)).toBe('That is all 3 we have in stock.')
  })

  it('names the per-order limit when there is plenty in stock', () => {
    expect(quantityLimitNote(snakePlant, 10)).toBe('The limit is 10 per order.')
  })
})

describe('stockState', () => {
  it('is "out" at zero, "low" at five or fewer, otherwise "in"', () => {
    expect(stockState(peaceLily)).toBe('out')
    expect(stockState(cactus)).toBe('low')
    expect(stockState(speckledMug)).toBe('low')
    expect(stockState({ stock: 6 })).toBe('in')
    expect(stockState(snakePlant)).toBe('in')
  })
})

describe('discountPercent', () => {
  it('is the whole-number saving against the compare-at price', () => {
    expect(discountPercent(snakePlant)).toBe(15) // 549 against 649
  })

  it('is zero without a compare-at price, or when that price is not higher', () => {
    expect(discountPercent(cactus)).toBe(0)
    expect(discountPercent({ price: 500, compareAtPrice: 500 })).toBe(0)
  })
})
