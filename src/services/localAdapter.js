import brand from '../data/brand.json'
import catalogue from '../data/catalogue.json'
import { queryProducts } from '../lib/catalogueQuery'
import { canCancel, formatOrderNumber } from '../lib/orders'
import { normalisePaging, paginate } from '../lib/paging'
import { cartTotals, findCoupon } from '../lib/pricing'
import { createJsonStore } from '../lib/storage'
import {
  cleanAddress,
  hasErrors,
  validateAddress,
  validateRegistration,
  validateSignIn,
} from '../lib/validation'
import { ApiError } from './ApiError'
import { hashPassword, randomHex } from './password'

const { rules } = brand
const DEMO_CUSTOMER = brand.demoUsers.find((user) => user.role === 'customer')

function validationError(errors, message = 'Please check the highlighted fields.') {
  const details = Object.entries(errors).map(([field, text]) => ({ field, message: text }))
  return new ApiError('VALIDATION_ERROR', message, { details })
}

function normaliseEmail(email) {
  return String(email ?? '')
    .trim()
    .toLowerCase()
}

function publicUser({ id, name, email, role }) {
  return { id, name, email, role }
}

/**
 * The default data layer: the bundled catalogue plus the browser's storage, with no server.
 * It follows the API contract (same shapes, same error codes, same business rules), so the
 * screens cannot tell it apart from the REST adapter.
 *
 * @param {object} options
 * @param {Storage} options.storage  where accounts, orders and stock levels are kept
 * @param {number} [options.latencyMs]  pause before each answer, so loading states show as they would with a server
 * @param {() => Date} [options.now]  clock, replaceable in tests
 */
export function createLocalAdapter({ storage, latencyMs = 0, now = () => new Date() }) {
  const store = createJsonStore(storage)

  function respond() {
    return new Promise((resolve) => setTimeout(resolve, latencyMs))
  }

  async function createUser({ name, email, password }) {
    const salt = randomHex(16)
    return {
      id: `u_${randomHex(8)}`,
      name: name.trim(),
      email: normaliseEmail(email),
      role: 'customer',
      salt,
      passwordHash: await hashPassword(password, salt),
      createdAt: now().toISOString(),
    }
  }

  let seeding = null

  /** Saved accounts. On first use the list is created with the demo customer in it. */
  async function loadUsers() {
    const saved = store.read('users', null)
    if (saved) return saved
    // Hashing takes a moment, so two calls can arrive before the list exists. They share one seed.
    seeding ??= createUser(DEMO_CUSTOMER).then((demoCustomer) => {
      store.write('users', [demoCustomer])
      return [demoCustomer]
    })
    return seeding
  }

  function startSession(user) {
    const token = randomHex(24)
    store.write('session', { token, userId: user.id })
    return { token, user: publicUser(user) }
  }

  async function requireUser() {
    const session = store.read('session', null)
    const users = session ? await loadUsers() : []
    const user = users.find((candidate) => candidate.id === session?.userId)
    if (!user) throw new ApiError('UNAUTHENTICATED', 'Please sign in to continue.')
    return user
  }

  /** The catalogue with each product's stock replaced by the level saved after local orders. */
  function currentProducts() {
    const savedStock = store.read('stock', {})
    return catalogue.map((product) =>
      product.id in savedStock ? { ...product, stock: savedStock[product.id] } : product,
    )
  }

  /** Takes ordered quantities out of stock (direction -1) or puts them back (direction 1). */
  function moveStock(lines, direction) {
    const levels = Object.fromEntries(currentProducts().map(({ id, stock }) => [id, stock]))
    const savedStock = store.read('stock', {})
    for (const { productId, quantity } of lines) {
      if (productId in levels) {
        savedStock[productId] = Math.max(0, levels[productId] + direction * quantity)
      }
    }
    store.write('stock', savedStock)
  }

  function ordersOf(user) {
    return store.read('orders', []).filter((order) => order.userId === user.id)
  }

  function findOrder(user, id) {
    const order = ordersOf(user).find((candidate) => candidate.id === id)
    if (!order) throw new ApiError('NOT_FOUND', 'We could not find that order.')
    return order
  }

  /** Checks each cart line against the current catalogue and returns it with the full product. */
  function resolveLines(items) {
    const products = new Map(currentProducts().map((product) => [product.id, product]))
    return items.map(({ productId, quantity }) => {
      const product = products.get(productId)
      if (!product) {
        throw new ApiError('NOT_FOUND', 'A product in your cart is no longer sold.')
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > rules.maxQuantityPerItem) {
        throw validationError({
          items: `Choose between 1 and ${rules.maxQuantityPerItem} of ${product.name}.`,
        })
      }
      if (quantity > product.stock) {
        throw new ApiError(
          'OUT_OF_STOCK',
          product.stock === 0
            ? `${product.name} is out of stock.`
            : `Only ${product.stock} of ${product.name} left in stock.`,
        )
      }
      return { product, quantity }
    })
  }

  return {
    mode: 'local',

    async register(input) {
      await respond()
      const errors = validateRegistration(input)
      if (hasErrors(errors)) throw validationError(errors)
      const users = await loadUsers()
      if (users.some((user) => user.email === normaliseEmail(input.email))) {
        throw new ApiError('CONFLICT', 'An account with this email already exists.', {
          details: [{ field: 'email', message: 'An account with this email already exists.' }],
        })
      }
      const user = await createUser(input)
      store.write('users', [...users, user])
      return startSession(user)
    },

    async login(input) {
      await respond()
      const errors = validateSignIn(input)
      if (hasErrors(errors)) throw validationError(errors)
      const users = await loadUsers()
      const user = users.find((candidate) => candidate.email === normaliseEmail(input.email))
      const matches = user && (await hashPassword(input.password, user.salt)) === user.passwordHash
      if (!matches) throw new ApiError('UNAUTHENTICATED', 'The email or password is not correct.')
      return startSession(user)
    },

    async me() {
      await respond()
      return { user: publicUser(await requireUser()) }
    },

    async logout() {
      store.remove('session')
    },

    async listCategories() {
      await respond()
      const items = brand.categories.map((category) => ({
        ...category,
        productCount: catalogue.filter((product) => product.category === category.slug).length,
      }))
      return { items }
    },

    async listProducts(query) {
      await respond()
      return queryProducts(currentProducts(), query)
    },

    async getProduct(slug) {
      await respond()
      const product = currentProducts().find((candidate) => candidate.slug === slug)
      if (!product) throw new ApiError('NOT_FOUND', 'We could not find that product.')
      return { product }
    },

    async placeOrder({ items, shippingAddress, couponCode = null }) {
      await respond()
      const user = await requireUser()
      const addressErrors = validateAddress(shippingAddress)
      if (hasErrors(addressErrors)) throw validationError(addressErrors)
      if (couponCode && !findCoupon(couponCode)) {
        throw validationError({ couponCode: 'This coupon code is not valid.' })
      }
      if (items.length === 0) {
        throw validationError({ items: 'Your cart is empty.' }, 'Your cart is empty.')
      }

      const lines = resolveLines(items)
      const totals = cartTotals(lines, couponCode)
      const placedAt = now().toISOString()
      const sequence = store.read('order-sequence', 0) + 1
      const order = {
        id: `o_${randomHex(8)}`,
        orderNumber: formatOrderNumber(sequence),
        userId: user.id,
        items: lines.map(({ product, quantity }) => ({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          quantity,
          art: product.art,
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: totals.couponCode,
        shipping: totals.shipping,
        total: totals.total,
        status: 'placed',
        statusHistory: [{ status: 'placed', at: placedAt }],
        shippingAddress: cleanAddress(shippingAddress),
        createdAt: placedAt,
      }

      store.write('order-sequence', sequence)
      store.write('orders', [...store.read('orders', []), order])
      moveStock(order.items, -1)
      return { order }
    },

    async listOrders(query = {}) {
      await respond()
      const user = await requireUser()
      const newestFirst = ordersOf(user).reverse()
      return paginate(newestFirst, normalisePaging(query))
    },

    async getOrder(id) {
      await respond()
      return { order: findOrder(await requireUser(), id) }
    },

    async cancelOrder(id) {
      await respond()
      const order = findOrder(await requireUser(), id)
      if (!canCancel(order)) {
        throw new ApiError('CONFLICT', 'This order can no longer be cancelled.')
      }
      const cancelled = {
        ...order,
        status: 'cancelled',
        statusHistory: [...order.statusHistory, { status: 'cancelled', at: now().toISOString() }],
      }
      const orders = store.read('orders', [])
      store.write(
        'orders',
        orders.map((candidate) => (candidate.id === id ? cancelled : candidate)),
      )
      moveStock(order.items, 1)
      return { order: cancelled }
    },
  }
}
