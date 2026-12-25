import { createLocalAdapter } from './localAdapter'
import { createRestAdapter } from './restAdapter'

/**
 * The data layer. Screens talk to one object with the methods below and never learn which
 * adapter is behind it. Both adapters answer with the shapes of the shared API contract and
 * reject with an ApiError that carries one of the contract's error codes.
 *
 * @typedef {object} User        { id, name, email, role }
 * @typedef {object} Product     every field of the catalogue: { id, slug, name, category, price, compareAtPrice, badge, rating, ratingCount, stock, shortDescription, description, features, specs, tags, art, createdAt }
 * @typedef {object} Address     { fullName, phone, line1, line2?, city, state, pincode }
 * @typedef {object} Order       { id, orderNumber, userId, items, subtotal, discount, couponCode, shipping, total, status, statusHistory, shippingAddress, createdAt }
 * @typedef {object} Page        { items, page, limit, total, totalPages }
 *
 * @typedef {object} StoreApi
 * @property {'local' | 'rest'} mode
 * @property {(input: { name: string, email: string, password: string }) => Promise<{ token: string, user: User }>} register
 * @property {(input: { email: string, password: string }) => Promise<{ token: string, user: User }>} login
 * @property {() => Promise<{ user: User }>} me  rejects with UNAUTHENTICATED when nobody is signed in
 * @property {() => Promise<void>} logout
 * @property {() => Promise<{ items: Array<{ slug: string, name: string, blurb: string, productCount: number }> }>} listCategories
 * @property {(query?: { search?: string, category?: string, minPrice?: number, maxPrice?: number, inStock?: boolean, sort?: string, page?: number, limit?: number }) => Promise<Page>} listProducts
 * @property {(slug: string) => Promise<{ product: Product }>} getProduct
 * @property {(input: { items: Array<{ productId: string, quantity: number }>, shippingAddress: Address, couponCode?: string | null }) => Promise<{ order: Order }>} placeOrder
 * @property {(query?: { page?: number, limit?: number }) => Promise<Page>} listOrders  the signed-in customer's orders, newest first
 * @property {(id: string) => Promise<{ order: Order }>} getOrder
 * @property {(id: string) => Promise<{ order: Order }>} cancelOrder
 */

/**
 * How long the local adapter waits before answering. Without it, data would arrive in the same
 * tick and the loading states that REST mode depends on would never be seen or exercised.
 */
const LOCAL_LATENCY_MS = 250

/**
 * Picks the adapter. VITE_API_URL is read by Vite when the app is built: when it is set the
 * app talks to that server, otherwise it runs entirely in the browser.
 *
 * @returns {StoreApi}
 */
export function createApi({ storage, env = import.meta.env }) {
  if (env.VITE_API_URL) {
    return createRestAdapter({ baseUrl: env.VITE_API_URL, storage })
  }
  return createLocalAdapter({ storage, latencyMs: LOCAL_LATENCY_MS })
}
