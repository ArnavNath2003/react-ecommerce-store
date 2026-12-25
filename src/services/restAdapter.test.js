import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { ApiError, fieldErrors } from './ApiError'
import { apiRoot, createRestAdapter } from './restAdapter'

const ROOT = 'https://api.example.test/api'
const TOKEN_STORAGE_KEY = 'leaf-ledger:token'

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function setup({ token } = {}) {
  const storage = createMemoryStorage()
  if (token) storage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(token))
  const fetch = vi.fn(async () => json({}))
  const api = createRestAdapter({ baseUrl: 'https://api.example.test', storage, fetch })
  const savedToken = () => JSON.parse(storage.getItem(TOKEN_STORAGE_KEY))
  return { api, fetch, savedToken }
}

/** The calls made so far as [{ method, url, headers, body }], with JSON bodies parsed. */
function requests(fetch) {
  return fetch.mock.calls.map(([url, init]) => ({
    method: init.method,
    url,
    headers: init.headers,
    body: init.body === undefined ? undefined : JSON.parse(init.body),
  }))
}

const address = {
  fullName: 'Asha Verma',
  phone: '9876543210',
  line1: '12 Lake View Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
}

describe('apiRoot', () => {
  it.each([
    'https://api.example.test',
    'https://api.example.test/',
    'https://api.example.test/api',
    'https://api.example.test/api/',
    '  https://api.example.test  ',
  ])('turns "%s" into the /api root', (baseUrl) => {
    expect(apiRoot(baseUrl)).toBe(ROOT)
  })
})

describe('catalogue requests', () => {
  it('lists products with the filters as a query string and no credentials', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    const page = { items: [], page: 2, limit: 12, total: 0, totalPages: 0 }
    fetch.mockResolvedValueOnce(json(page))

    const result = await api.listProducts({
      search: 'desk lamp',
      category: 'desk',
      minPrice: 0,
      maxPrice: 2000,
      inStock: true,
      sort: 'price-asc',
      page: 2,
      limit: 12,
    })

    expect(result).toEqual(page)
    const [request] = requests(fetch)
    expect(request.method).toBe('GET')
    expect(request.url).toBe(
      `${ROOT}/products?search=desk+lamp&category=desk&minPrice=0&maxPrice=2000&inStock=true&sort=price-asc&page=2&limit=12`,
    )
    expect(request.headers).toEqual({ Accept: 'application/json' })
    expect(request.body).toBeUndefined()
  })

  it('leaves unset filters out of the query string', async () => {
    const { api, fetch } = setup()
    await api.listProducts({
      search: '',
      category: '',
      minPrice: null,
      maxPrice: undefined,
      inStock: false,
      sort: 'newest',
    })
    expect(requests(fetch)[0].url).toBe(`${ROOT}/products?sort=newest`)
  })

  it('lists products without any query when called with nothing', async () => {
    const { api, fetch } = setup()
    await api.listProducts()
    expect(requests(fetch)[0].url).toBe(`${ROOT}/products`)
  })

  it('lists categories', async () => {
    const { api, fetch } = setup()
    await api.listCategories()
    expect(requests(fetch)[0]).toMatchObject({ method: 'GET', url: `${ROOT}/categories` })
  })

  it('reads one product by slug, escaping the slug', async () => {
    const { api, fetch } = setup()
    fetch.mockResolvedValueOnce(json({ product: { slug: 'snake-plant' } }))
    await expect(api.getProduct('snake-plant')).resolves.toEqual({
      product: { slug: 'snake-plant' },
    })
    await api.getProduct('a/b c')
    expect(requests(fetch).map((request) => request.url)).toEqual([
      `${ROOT}/products/snake-plant`,
      `${ROOT}/products/a%2Fb%20c`,
    ])
  })
})

describe('account requests', () => {
  const session = {
    token: 'jwt-from-server',
    user: { id: 'u1', name: 'Asha Verma', role: 'customer' },
  }

  it('registers with a JSON body and keeps the returned token', async () => {
    const { api, fetch, savedToken } = setup()
    fetch.mockResolvedValueOnce(json(session, 201))
    const details = {
      name: 'Asha Verma',
      email: 'asha@leafledger.example',
      password: 'Customer@123',
    }

    await expect(api.register(details)).resolves.toEqual(session)

    expect(requests(fetch)[0]).toEqual({
      method: 'POST',
      url: `${ROOT}/auth/register`,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: details,
    })
    expect(savedToken()).toBe('jwt-from-server')
  })

  it('signs in and keeps the returned token', async () => {
    const { api, fetch, savedToken } = setup()
    fetch.mockResolvedValueOnce(json(session))
    const credentials = { email: 'asha@leafledger.example', password: 'Customer@123' }

    await expect(api.login(credentials)).resolves.toEqual(session)

    expect(requests(fetch)[0]).toMatchObject({
      method: 'POST',
      url: `${ROOT}/auth/login`,
      body: credentials,
    })
    expect(savedToken()).toBe('jwt-from-server')
  })

  it('does not keep a token when signing in fails', async () => {
    const { api, fetch, savedToken } = setup()
    fetch.mockResolvedValueOnce(
      json({ error: { code: 'UNAUTHENTICATED', message: 'Wrong email or password' } }, 401),
    )
    await expect(api.login({ email: 'a@b.co', password: 'nope' })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      status: 401,
    })
    expect(savedToken()).toBeNull()
  })

  it('asks who is signed in with the token as a bearer header', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    fetch.mockResolvedValueOnce(json({ user: session.user }))

    await expect(api.me()).resolves.toEqual({ user: session.user })

    expect(requests(fetch)[0]).toEqual({
      method: 'GET',
      url: `${ROOT}/auth/me`,
      headers: { Accept: 'application/json', Authorization: 'Bearer saved-token' },
      body: undefined,
    })
  })

  it('rejects protected calls without a token and without touching the network', async () => {
    const { api, fetch } = setup()
    await expect(api.me()).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 })
    await expect(api.listOrders()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' })
    await expect(api.placeOrder({ items: [], shippingAddress: address })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('forgets a token the server no longer accepts', async () => {
    const { api, fetch, savedToken } = setup({ token: 'expired-token' })
    fetch.mockResolvedValueOnce(
      json({ error: { code: 'UNAUTHENTICATED', message: 'Token expired' } }, 401),
    )
    await expect(api.me()).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      message: 'Token expired',
    })
    expect(savedToken()).toBeNull()
  })

  it('signs out by forgetting the token, with no request', async () => {
    const { api, fetch, savedToken } = setup({ token: 'saved-token' })
    await api.logout()
    expect(savedToken()).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('order requests', () => {
  const auth = { Authorization: 'Bearer saved-token' }

  it('copies the cart to the server and then creates the order', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    const order = { id: 'o1', orderNumber: 'LL-000123', status: 'placed' }
    fetch
      .mockResolvedValueOnce(json({ cart: { items: [], subtotal: 0 } }))
      .mockResolvedValueOnce(json({ cart: {} }))
      .mockResolvedValueOnce(json({ cart: {} }))
      .mockResolvedValueOnce(json({ order }, 201))

    const result = await api.placeOrder({
      items: [
        { productId: 'p01', quantity: 2 },
        { productId: 'p04', quantity: 1 },
      ],
      shippingAddress: address,
      couponCode: 'WELCOME10',
    })

    expect(result).toEqual({ order })
    const calls = requests(fetch)
    expect(calls.map(({ method, url, body }) => ({ method, url, body }))).toEqual([
      { method: 'DELETE', url: `${ROOT}/cart`, body: undefined },
      { method: 'PUT', url: `${ROOT}/cart/items/p01`, body: { quantity: 2 } },
      { method: 'PUT', url: `${ROOT}/cart/items/p04`, body: { quantity: 1 } },
      {
        method: 'POST',
        url: `${ROOT}/orders`,
        body: { shippingAddress: address, couponCode: 'WELCOME10' },
      },
    ])
    for (const call of calls) expect(call.headers).toMatchObject(auth)
  })

  it('sends no coupon field when no coupon is applied', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    await api.placeOrder({
      items: [{ productId: 'p01', quantity: 1 }],
      shippingAddress: address,
      couponCode: null,
    })
    expect(requests(fetch).at(-1).body).toEqual({ shippingAddress: address })
  })

  it('does not create the order when a cart line is refused', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    fetch
      .mockResolvedValueOnce(json({ cart: {} }))
      .mockResolvedValueOnce(
        json({ error: { code: 'OUT_OF_STOCK', message: 'Only 1 Desert Cactus left' } }, 409),
      )

    await expect(
      api.placeOrder({ items: [{ productId: 'p04', quantity: 3 }], shippingAddress: address }),
    ).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
      status: 409,
      message: 'Only 1 Desert Cactus left',
    })

    expect(requests(fetch).map((request) => request.method)).toEqual(['DELETE', 'PUT'])
  })

  it("lists the customer's orders with paging", async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    await api.listOrders({ page: 2, limit: 5 })
    expect(requests(fetch)[0]).toMatchObject({
      method: 'GET',
      url: `${ROOT}/orders?page=2&limit=5`,
      headers: auth,
    })
  })

  it('reads one order', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    await api.getOrder('o1')
    expect(requests(fetch)[0]).toMatchObject({
      method: 'GET',
      url: `${ROOT}/orders/o1`,
      headers: auth,
    })
  })

  it('cancels an order with a POST that has no body', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    fetch.mockResolvedValueOnce(json({ order: { id: 'o1', status: 'cancelled' } }))

    await expect(api.cancelOrder('o1')).resolves.toEqual({
      order: { id: 'o1', status: 'cancelled' },
    })

    expect(requests(fetch)[0]).toEqual({
      method: 'POST',
      url: `${ROOT}/orders/o1/cancel`,
      headers: { Accept: 'application/json', ...auth },
      body: undefined,
    })
  })
})

describe('error mapping', () => {
  it('turns an error body into an ApiError with code, message, status and details', async () => {
    const { api, fetch } = setup()
    const details = [
      { field: 'shippingAddress.pincode', message: 'Pincode must be 6 digits' },
      { field: 'email', message: 'Email is already registered' },
    ]
    fetch.mockResolvedValueOnce(
      json({ error: { code: 'VALIDATION_ERROR', message: 'Check your details', details } }, 400),
    )

    const error = await api.register({}).catch((caught) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Check your details',
      status: 400,
      details,
    })
    expect(fieldErrors(error)).toEqual({
      pincode: 'Pincode must be 6 digits',
      email: 'Email is already registered',
    })
  })

  it.each([
    [400, 'VALIDATION_ERROR'],
    [401, 'UNAUTHENTICATED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [429, 'RATE_LIMITED'],
    [500, 'INTERNAL'],
    [503, 'INTERNAL'],
  ])('maps a bare %i response to %s', async (status, code) => {
    const { api, fetch } = setup()
    fetch.mockResolvedValueOnce(new Response('<h1>Oops</h1>', { status }))

    await expect(api.listCategories()).rejects.toMatchObject({
      code,
      status,
      message: `The server answered with status ${status}.`,
      details: [],
    })
  })

  it('reports an unreachable server as a NETWORK error', async () => {
    const { api, fetch } = setup()
    fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const error = await api.listProducts().catch((caught) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.code).toBe('NETWORK')
    expect(error.status).toBeNull()
  })

  it('answers null for a 204 response', async () => {
    const { api, fetch } = setup({ token: 'saved-token' })
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await expect(api.cancelOrder('o1')).resolves.toBeNull()
  })

  it('uses the global fetch when none is passed in', async () => {
    const globalFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ items: [] }))
    const api = createRestAdapter({
      baseUrl: 'https://api.example.test',
      storage: createMemoryStorage(),
    })

    await expect(api.listCategories()).resolves.toEqual({ items: [] })

    expect(globalFetch).toHaveBeenCalledWith(
      `${ROOT}/categories`,
      expect.objectContaining({ method: 'GET' }),
    )
  })
})
