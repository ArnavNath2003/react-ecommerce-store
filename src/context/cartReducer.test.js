import { describe, expect, it } from 'vitest'
import catalogue from '../data/catalogue.json'
import { createJsonStore, createMemoryStorage } from '../lib/storage'
import { cartReducer, loadCart, reconcileItems } from './cartReducer'

const bySlug = (slug) => catalogue.find((product) => product.slug === slug)
const snakePlant = bySlug('snake-plant') // 34 in stock
const cactus = bySlug('desert-cactus') // 3 in stock
const peaceLily = bySlug('peace-lily') // out of stock

const emptyCart = { items: [], couponCode: null, isPanelOpen: false }
const cartWith = (...lines) => ({
  ...emptyCart,
  items: lines.map(([product, quantity]) => ({ product, quantity })),
})
const quantities = (state) => state.items.map((item) => [item.product.slug, item.quantity])

describe('cartReducer', () => {
  it('adds a new line', () => {
    const state = cartReducer(emptyCart, { type: 'item_added', product: snakePlant, quantity: 2 })
    expect(quantities(state)).toEqual([['snake-plant', 2]])
  })

  it('adds to the quantity of a product that is already in the cart', () => {
    const state = cartReducer(cartWith([snakePlant, 2], [cactus, 1]), {
      type: 'item_added',
      product: snakePlant,
      quantity: 3,
    })
    expect(quantities(state)).toEqual([
      ['snake-plant', 5],
      ['desert-cactus', 1],
    ])
  })

  it('never goes above ten of one product', () => {
    const state = cartReducer(cartWith([snakePlant, 8]), {
      type: 'item_added',
      product: snakePlant,
      quantity: 5,
    })
    expect(quantities(state)).toEqual([['snake-plant', 10]])
  })

  it('never goes above the stock', () => {
    const added = cartReducer(emptyCart, { type: 'item_added', product: cactus, quantity: 9 })
    expect(quantities(added)).toEqual([['desert-cactus', 3]])

    const set = cartReducer(added, { type: 'quantity_set', productId: cactus.id, quantity: 7 })
    expect(quantities(set)).toEqual([['desert-cactus', 3]])
  })

  it('does not add a product that is out of stock', () => {
    const state = cartReducer(emptyCart, { type: 'item_added', product: peaceLily, quantity: 1 })
    expect(state).toBe(emptyCart)
  })

  it('sets a quantity, and removes the line at zero', () => {
    const cart = cartWith([snakePlant, 2], [cactus, 1])
    const changed = cartReducer(cart, {
      type: 'quantity_set',
      productId: snakePlant.id,
      quantity: 6,
    })
    expect(quantities(changed)).toEqual([
      ['snake-plant', 6],
      ['desert-cactus', 1],
    ])

    const removed = cartReducer(changed, {
      type: 'quantity_set',
      productId: cactus.id,
      quantity: 0,
    })
    expect(quantities(removed)).toEqual([['snake-plant', 6]])
  })

  it('removes a line', () => {
    const state = cartReducer(cartWith([snakePlant, 2], [cactus, 1]), {
      type: 'item_removed',
      productId: snakePlant.id,
    })
    expect(quantities(state)).toEqual([['desert-cactus', 1]])
  })

  it('applies and removes a coupon, and clearing the cart drops both lines and coupon', () => {
    const withCoupon = cartReducer(cartWith([snakePlant, 1]), {
      type: 'coupon_applied',
      code: 'WELCOME10',
    })
    expect(withCoupon.couponCode).toBe('WELCOME10')
    expect(cartReducer(withCoupon, { type: 'coupon_removed' }).couponCode).toBeNull()
    expect(cartReducer(withCoupon, { type: 'cleared' })).toEqual(emptyCart)
  })

  it('opens and closes the panel without touching the lines', () => {
    const cart = cartWith([snakePlant, 1])
    const opened = cartReducer(cart, { type: 'panel_opened' })
    expect(opened.isPanelOpen).toBe(true)
    expect(opened.items).toBe(cart.items)
    expect(cartReducer(opened, { type: 'panel_closed' }).isPanelOpen).toBe(false)
  })

  it('does not change the state it was given', () => {
    const cart = cartWith([snakePlant, 2])
    const snapshot = structuredClone(cart)
    cartReducer(cart, { type: 'item_added', product: snakePlant, quantity: 1 })
    cartReducer(cart, { type: 'quantity_set', productId: snakePlant.id, quantity: 9 })
    expect(cart).toEqual(snapshot)
  })

  it('throws on an action it does not know', () => {
    expect(() => cartReducer(emptyCart, { type: 'teleported' })).toThrow('Unknown cart action')
  })
})

describe('reconcileItems', () => {
  const { items } = cartWith([snakePlant, 2], [cactus, 3])

  it('reports no change when nothing differs', () => {
    const result = reconcileItems(items, { products: [snakePlant, cactus], missingIds: [] })
    expect(result.changed).toBe(false)
    expect(result.items).toEqual(items)
  })

  it('takes over a new price', () => {
    const dearer = { ...snakePlant, price: 599 }
    const result = reconcileItems(items, { products: [dearer, cactus], missingIds: [] })
    expect(result.changed).toBe(true)
    expect(result.items[0]).toEqual({ product: dearer, quantity: 2 })
  })

  it('cuts a quantity down to the stock that is left, and drops a sold-out line', () => {
    const oneLeft = reconcileItems(items, {
      products: [snakePlant, { ...cactus, stock: 1 }],
      missingIds: [],
    })
    expect(oneLeft.changed).toBe(true)
    expect(oneLeft.items.map((item) => item.quantity)).toEqual([2, 1])

    const soldOut = reconcileItems(items, {
      products: [snakePlant, { ...cactus, stock: 0 }],
      missingIds: [],
    })
    expect(soldOut.items.map((item) => item.product.slug)).toEqual(['snake-plant'])
  })

  it('drops a product that no longer exists and keeps lines that were not re-read', () => {
    const result = reconcileItems(items, { products: [], missingIds: [cactus.id] })
    expect(result.changed).toBe(true)
    expect(result.items).toEqual([items[0]])
  })
})

describe('loadCart', () => {
  const storeWith = (value) => {
    const storage = createMemoryStorage()
    if (value !== undefined) storage.setItem('leaf-ledger:cart', value)
    return createJsonStore(storage)
  }

  it('starts empty when nothing is saved', () => {
    expect(loadCart(storeWith())).toEqual(emptyCart)
  })

  it('restores saved lines and coupon, with the panel closed', () => {
    const saved = { items: [{ product: snakePlant, quantity: 2 }], couponCode: 'WELCOME10' }
    expect(loadCart(storeWith(JSON.stringify(saved)))).toEqual({ ...saved, isPanelOpen: false })
  })

  it('starts empty when the saved value is damaged', () => {
    expect(loadCart(storeWith('{"items": [oops'))).toEqual(emptyCart)
    expect(loadCart(storeWith('{"items": "none"}'))).toEqual(emptyCart)
  })
})
