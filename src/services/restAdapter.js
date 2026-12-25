import { createJsonStore } from '../lib/storage'
import { ApiError, codeForStatus } from './ApiError'

const TOKEN_KEY = 'token'

/** Accepts "http://host:4000", "http://host:4000/" or "http://host:4000/api" and returns ".../api". */
export function apiRoot(baseUrl) {
  const trimmed = String(baseUrl)
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/, '')
  return `${trimmed}/api`
}

/** Turns { category: 'desk', page: 2 } into "?category=desk&page=2", skipping empty values. */
function queryString(query = {}) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(query)) {
    const unset = value === undefined || value === null || value === '' || value === false
    if (!unset) params.set(name, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/**
 * The data layer over HTTP, for the companion REST API. Every call maps to one endpoint of the
 * API contract, except placeOrder, which first copies the browser's cart to the server.
 *
 * @param {object} options
 * @param {string} options.baseUrl  address of the API server (VITE_API_URL)
 * @param {Storage} options.storage  where the bearer token is kept between visits
 * @param {typeof fetch} [options.fetch]  replaceable in tests
 */
export function createRestAdapter({
  baseUrl,
  storage,
  fetch: send = (url, init) => globalThis.fetch(url, init),
}) {
  const root = apiRoot(baseUrl)
  const store = createJsonStore(storage)

  async function request(method, path, { body, auth = false } = {}) {
    const headers = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (auth) {
      const token = store.read(TOKEN_KEY, null)
      if (!token) throw new ApiError('UNAUTHENTICATED', 'Please sign in to continue.')
      headers.Authorization = `Bearer ${token}`
    }

    let response
    try {
      response = await send(`${root}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(
        'NETWORK',
        'Could not reach the server. Check your connection and try again.',
      )
    }

    const payload = response.status === 204 ? null : await response.json().catch(() => null)
    if (!response.ok) {
      const problem = payload?.error ?? {}
      throw new ApiError(
        problem.code ?? codeForStatus(response.status),
        problem.message ?? `The server answered with status ${response.status}.`,
        { status: response.status, details: problem.details ?? [] },
      )
    }
    return payload
  }

  /** Both sign-in routes answer { token, user }; the token is saved for later requests. */
  async function openSession(path, body) {
    const session = await request('POST', path, { body })
    store.write(TOKEN_KEY, session.token)
    return session
  }

  return {
    mode: 'rest',

    register({ name, email, password }) {
      return openSession('/auth/register', { name, email, password })
    },

    login({ email, password }) {
      return openSession('/auth/login', { email, password })
    },

    async me() {
      try {
        return await request('GET', '/auth/me', { auth: true })
      } catch (error) {
        if (error.code === 'UNAUTHENTICATED') store.remove(TOKEN_KEY)
        throw error
      }
    },

    async logout() {
      store.remove(TOKEN_KEY)
    },

    listCategories() {
      return request('GET', '/categories')
    },

    listProducts(query) {
      return request('GET', `/products${queryString(query)}`)
    },

    getProduct(slug) {
      return request('GET', `/products/${encodeURIComponent(slug)}`)
    },

    /**
     * The contract builds an order from the server-side cart, while this shop keeps the cart in
     * the browser so that visitors can fill it before signing in. So the server cart is emptied,
     * filled with the browser's lines, and then turned into the order.
     */
    async placeOrder({ items, shippingAddress, couponCode = null }) {
      await request('DELETE', '/cart', { auth: true })
      for (const { productId, quantity } of items) {
        await request('PUT', `/cart/items/${encodeURIComponent(productId)}`, {
          auth: true,
          body: { quantity },
        })
      }
      const body = couponCode ? { shippingAddress, couponCode } : { shippingAddress }
      return request('POST', '/orders', { auth: true, body })
    },

    listOrders(query) {
      return request('GET', `/orders${queryString(query)}`, { auth: true })
    },

    getOrder(id) {
      return request('GET', `/orders/${encodeURIComponent(id)}`, { auth: true })
    },

    cancelOrder(id) {
      return request('POST', `/orders/${encodeURIComponent(id)}/cancel`, { auth: true })
    },
  }
}
