import { beforeEach, describe, expect, it } from 'vitest'
import brand from '../data/brand.json'
import { createMemoryStorage } from '../lib/storage'
import { createLocalAdapter } from './localAdapter'

const DEMO = brand.demoUsers.find((user) => user.role === 'customer')
const demoLogin = { email: DEMO.email, password: DEMO.password }

const address = {
  fullName: 'Asha Verma',
  phone: '9876543210',
  line1: '12 Lake View Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
}

const SNAKE_PLANT = { id: 'p01', slug: 'snake-plant', price: 549, stock: 34 }
const CACTUS = { id: 'p04', slug: 'desert-cactus', price: 349, stock: 3 }

let storage
let api
let clock

/** A second adapter on the same storage: what the app gets after the page is reloaded. */
function reload() {
  return createLocalAdapter({ storage, now: () => new Date(clock) })
}

beforeEach(() => {
  storage = createMemoryStorage()
  clock = Date.parse('2026-12-24T10:00:00.000Z')
  api = reload()
})

async function stockOf(slug) {
  return (await api.getProduct(slug)).product.stock
}

function order(items, extra = {}) {
  return api.placeOrder({ items, shippingAddress: address, ...extra })
}

describe('catalogue', () => {
  it('lists the five categories with their product counts', async () => {
    const { items } = await api.listCategories()
    expect(items.map(({ slug, productCount }) => [slug, productCount])).toEqual([
      ['plants', 6],
      ['pots-planters', 5],
      ['desk', 6],
      ['stationery', 4],
      ['mugs-bottles', 3],
    ])
    expect(Object.keys(items[0])).toEqual(['slug', 'name', 'blurb', 'productCount'])
  })

  it('lists products one page at a time, in the list shape of the contract', async () => {
    const page = await api.listProducts()
    expect(page).toMatchObject({ page: 1, limit: 12, total: 24, totalPages: 2 })
    expect(page.items).toHaveLength(12)
  })

  it('applies filters and sorting', async () => {
    const { items } = await api.listProducts({ category: 'mugs-bottles', sort: 'price-desc' })
    expect(items.map((product) => product.price)).toEqual([899, 479, 449])
  })

  it('reads one product by slug with every catalogue field', async () => {
    const { product } = await api.getProduct('snake-plant')
    expect(Object.keys(product)).toEqual([
      'id',
      'slug',
      'name',
      'category',
      'price',
      'compareAtPrice',
      'badge',
      'rating',
      'ratingCount',
      'stock',
      'shortDescription',
      'description',
      'features',
      'specs',
      'tags',
      'art',
      'createdAt',
    ])
  })

  it('rejects an unknown slug with NOT_FOUND', async () => {
    await expect(api.getProduct('umbrella')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    })
  })
})

describe('accounts', () => {
  it('has the demo customer from the start', async () => {
    const session = await api.login(demoLogin)
    expect(session.token).toEqual(expect.any(String))
    expect(session.user).toEqual({
      id: expect.any(String),
      name: 'Asha Verma',
      email: 'asha@leafledger.example',
      role: 'customer',
    })
  })

  it('accepts the email in any letter case', async () => {
    const { user } = await api.login({ ...demoLogin, email: 'ASHA@LeafLedger.Example' })
    expect(user.name).toBe('Asha Verma')
  })

  it('rejects a wrong password and an unknown email in the same way', async () => {
    const expected = {
      code: 'UNAUTHENTICATED',
      status: 401,
      message: 'The email or password is not correct.',
    }
    await expect(api.login({ ...demoLogin, password: 'Customer@124' })).rejects.toMatchObject(
      expected,
    )
    await expect(
      api.login({ email: 'nobody@leafledger.example', password: DEMO.password }),
    ).rejects.toMatchObject(expected)
  })

  it('creates the demo customer once, even when two calls race on first use', async () => {
    const [first, second] = await Promise.all([api.login(demoLogin), api.login(demoLogin)])
    expect(first.user.id).toBe(second.user.id)
    expect(JSON.parse(storage.getItem('leaf-ledger:users'))).toHaveLength(1)
    await expect(api.me()).resolves.toEqual({ user: second.user })
  })

  it('registers a customer and signs them in', async () => {
    const { token, user } = await api.register({
      name: '  Ravi Kumar ',
      email: 'Ravi@Example.com',
      password: 'Planter42',
    })
    expect(token).toEqual(expect.any(String))
    expect(user).toEqual({
      id: expect.any(String),
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      role: 'customer',
    })
    await expect(api.me()).resolves.toEqual({ user })
  })

  it('rejects invalid registration details with a message per field', async () => {
    const error = await api.register({ name: '', email: 'ravi', password: 'short' }).catch((e) => e)
    expect(error).toMatchObject({ code: 'VALIDATION_ERROR', status: 400 })
    expect(error.details.map((detail) => detail.field)).toEqual(['name', 'email', 'password'])
  })

  it('rejects an email that already has an account', async () => {
    const duplicate = api.register({
      name: 'Another Asha',
      email: DEMO.email,
      password: 'Planter42',
    })
    await expect(duplicate).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      details: [{ field: 'email', message: 'An account with this email already exists.' }],
    })
  })

  it('stores passwords only as a salted SHA-256 hash', async () => {
    await api.register({ name: 'Ravi Kumar', email: 'ravi@example.com', password: 'Planter42' })
    await api.register({ name: 'Meera Nair', email: 'meera@example.com', password: 'Planter42' })

    const raw = storage.getItem('leaf-ledger:users')
    expect(raw).not.toContain('Planter42')
    expect(raw).not.toContain(DEMO.password)

    const [demo, ravi, meera] = JSON.parse(raw)
    for (const saved of [demo, ravi, meera]) {
      expect(saved).not.toHaveProperty('password')
      expect(saved.salt).toMatch(/^[0-9a-f]{32}$/)
      expect(saved.passwordHash).toMatch(/^[0-9a-f]{64}$/)
    }
    // The same password under two salts gives two different hashes.
    expect(ravi.salt).not.toBe(meera.salt)
    expect(ravi.passwordHash).not.toBe(meera.passwordHash)
  })

  it('keeps the session across a reload and ends it on sign-out', async () => {
    const { user } = await api.login(demoLogin)
    api = reload()
    await expect(api.me()).resolves.toEqual({ user })

    await api.logout()
    await expect(api.me()).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 })
  })

  it('says UNAUTHENTICATED when nobody is signed in', async () => {
    await expect(api.me()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' })
  })
})

describe('placing an order', () => {
  beforeEach(async () => {
    await api.login(demoLogin)
  })

  it('creates an order in the shape of the contract', async () => {
    const { order: placed } = await order([{ productId: SNAKE_PLANT.id, quantity: 2 }])

    expect(placed).toEqual({
      id: expect.any(String),
      orderNumber: 'LL-000001',
      userId: expect.any(String),
      items: [
        {
          productId: 'p01',
          slug: 'snake-plant',
          name: 'Snake Plant',
          price: 549,
          quantity: 2,
          art: expect.objectContaining({ kind: 'plant-snake' }),
        },
      ],
      subtotal: 1098,
      discount: 0,
      couponCode: null,
      shipping: 0,
      total: 1098,
      status: 'placed',
      statusHistory: [{ status: 'placed', at: '2026-12-24T10:00:00.000Z' }],
      shippingAddress: address,
      createdAt: '2026-12-24T10:00:00.000Z',
    })
  })

  it('numbers orders in sequence', async () => {
    const first = await order([{ productId: SNAKE_PLANT.id, quantity: 1 }])
    const second = await order([{ productId: SNAKE_PLANT.id, quantity: 1 }])
    expect([first.order.orderNumber, second.order.orderNumber]).toEqual(['LL-000001', 'LL-000002'])
    expect(first.order.id).not.toBe(second.order.id)
  })

  it('works out the money itself: coupon first, then shipping', async () => {
    const { order: placed } = await order([{ productId: SNAKE_PLANT.id, quantity: 2 }], {
      couponCode: 'welcome10',
    })
    expect(placed).toMatchObject({
      subtotal: 1098,
      discount: 110,
      couponCode: 'WELCOME10',
      shipping: 79,
      total: 1067,
    })
  })

  it('takes the ordered quantity out of stock', async () => {
    await order([
      { productId: SNAKE_PLANT.id, quantity: 2 },
      { productId: CACTUS.id, quantity: 3 },
    ])
    expect(await stockOf('snake-plant')).toBe(32)
    expect(await stockOf('desert-cactus')).toBe(0)

    const inStock = await api.listProducts({ category: 'plants', inStock: true })
    expect(inStock.items.map((product) => product.slug)).not.toContain('desert-cactus')
  })

  it('keeps the reduced stock after a reload', async () => {
    await order([{ productId: SNAKE_PLANT.id, quantity: 4 }])
    api = reload()
    expect(await stockOf('snake-plant')).toBe(30)
  })

  it('refuses more than is in stock and changes nothing', async () => {
    const tooMany = order([
      { productId: SNAKE_PLANT.id, quantity: 1 },
      { productId: CACTUS.id, quantity: 4 },
    ])
    await expect(tooMany).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
      status: 409,
      message: 'Only 3 of Desert Cactus left in stock.',
    })
    expect(await stockOf('snake-plant')).toBe(34)
    expect(await stockOf('desert-cactus')).toBe(3)
    expect((await api.listOrders()).total).toBe(0)
  })

  it('refuses a product that is out of stock', async () => {
    await expect(order([{ productId: 'p06', quantity: 1 }])).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
      message: 'Peace Lily is out of stock.',
    })
  })

  it.each([0, 11, 1.5])('refuses a quantity of %s', async (quantity) => {
    await expect(order([{ productId: SNAKE_PLANT.id, quantity }])).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    })
  })

  it('refuses an empty cart, an unknown product and an unknown coupon', async () => {
    await expect(order([])).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Your cart is empty.',
    })
    await expect(order([{ productId: 'p99', quantity: 1 }])).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    await expect(
      order([{ productId: SNAKE_PLANT.id, quantity: 1 }], { couponCode: 'FREESTUFF' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'couponCode', message: 'This coupon code is not valid.' }],
    })
  })

  it('refuses an address with a bad phone number or pincode', async () => {
    const error = await api
      .placeOrder({
        items: [{ productId: SNAKE_PLANT.id, quantity: 1 }],
        shippingAddress: { ...address, phone: '12345', pincode: '5600' },
      })
      .catch((caught) => caught)
    expect(error).toMatchObject({ code: 'VALIDATION_ERROR', status: 400 })
    expect(error.details.map((detail) => detail.field)).toEqual(['phone', 'pincode'])
    expect(await stockOf('snake-plant')).toBe(34)
  })

  it('needs a signed-in customer', async () => {
    await api.logout()
    await expect(order([{ productId: SNAKE_PLANT.id, quantity: 1 }])).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    })
  })
})

describe('order history', () => {
  beforeEach(async () => {
    await api.login(demoLogin)
  })

  it('lists the orders newest first, in pages', async () => {
    for (let count = 1; count <= 3; count += 1) {
      clock += 60_000
      await order([{ productId: SNAKE_PLANT.id, quantity: 1 }])
    }

    const firstPage = await api.listOrders({ page: 1, limit: 2 })
    expect(firstPage).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 })
    expect(firstPage.items.map((placed) => placed.orderNumber)).toEqual(['LL-000003', 'LL-000002'])

    const secondPage = await api.listOrders({ page: 2, limit: 2 })
    expect(secondPage.items.map((placed) => placed.orderNumber)).toEqual(['LL-000001'])
  })

  it("keeps one customer's orders away from another", async () => {
    const { order: ashasOrder } = await order([{ productId: SNAKE_PLANT.id, quantity: 1 }])

    await api.register({ name: 'Ravi Kumar', email: 'ravi@example.com', password: 'Planter42' })

    expect((await api.listOrders()).items).toEqual([])
    await expect(api.getOrder(ashasOrder.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    })
    await expect(api.cancelOrder(ashasOrder.id)).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('reads one order by id', async () => {
    const { order: placed } = await order([{ productId: CACTUS.id, quantity: 1 }])
    await expect(api.getOrder(placed.id)).resolves.toEqual({ order: placed })
  })

  it('cancels a placed order and puts its items back in stock', async () => {
    const { order: placed } = await order([{ productId: CACTUS.id, quantity: 2 }])
    expect(await stockOf('desert-cactus')).toBe(1)

    clock += 5 * 60_000
    const { order: cancelled } = await api.cancelOrder(placed.id)

    expect(cancelled.status).toBe('cancelled')
    expect(cancelled.statusHistory).toEqual([
      { status: 'placed', at: '2026-12-24T10:00:00.000Z' },
      { status: 'cancelled', at: '2026-12-24T10:05:00.000Z' },
    ])
    expect(await stockOf('desert-cactus')).toBe(3)
    await expect(api.getOrder(placed.id)).resolves.toEqual({ order: cancelled })
  })

  it('refuses to cancel an order twice', async () => {
    const { order: placed } = await order([{ productId: CACTUS.id, quantity: 1 }])
    await api.cancelOrder(placed.id)

    await expect(api.cancelOrder(placed.id)).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
    })
    expect(await stockOf('desert-cactus')).toBe(3)
  })
})
