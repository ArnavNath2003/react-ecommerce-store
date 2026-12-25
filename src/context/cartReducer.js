import { purchaseLimit } from '../lib/pricing'

export const CART_STORAGE_KEY = 'cart'

/** Restores the saved cart. The panel always starts closed. */
export function loadCart(store) {
  const saved = store.read(CART_STORAGE_KEY, null)
  return {
    items: Array.isArray(saved?.items) ? saved.items : [],
    couponCode: saved?.couponCode ?? null,
    isPanelOpen: false,
  }
}

/**
 * Brings cart lines up to date with freshly loaded products: new prices and stock are taken
 * over, quantities are cut to what can be bought now, and lines whose product is gone or sold
 * out are dropped. Lines that were not re-read stay as they are.
 */
export function reconcileItems(items, { products, missingIds }) {
  const fresh = new Map(products.map((product) => [product.id, product]))
  let changed = false

  const next = items.flatMap((item) => {
    if (missingIds.includes(item.product.id)) {
      changed = true
      return []
    }
    const product = fresh.get(item.product.id)
    if (!product) return [item]

    const quantity = Math.min(item.quantity, purchaseLimit(product))
    if (quantity !== item.quantity || product.price !== item.product.price) changed = true
    return quantity > 0 ? [{ product, quantity }] : []
  })

  return { items: next, changed }
}

function setQuantity(items, productId, quantity) {
  return items.flatMap((item) => {
    if (item.product.id !== productId) return [item]
    const allowed = Math.min(quantity, purchaseLimit(item.product))
    return allowed > 0 ? [{ ...item, quantity: allowed }] : []
  })
}

/**
 * All cart changes go through here. Quantities can never exceed the stock or the per-item
 * limit, whatever the screens ask for.
 */
export function cartReducer(state, action) {
  switch (action.type) {
    case 'item_added': {
      const { product, quantity } = action
      const existing = state.items.find((item) => item.product.id === product.id)
      const allowed = Math.min((existing?.quantity ?? 0) + quantity, purchaseLimit(product))
      if (allowed <= 0) return state
      const line = { product, quantity: allowed }
      const items = existing
        ? state.items.map((item) => (item === existing ? line : item))
        : [...state.items, line]
      return { ...state, items }
    }
    case 'quantity_set':
      return { ...state, items: setQuantity(state.items, action.productId, action.quantity) }
    case 'item_removed':
      return { ...state, items: setQuantity(state.items, action.productId, 0) }
    case 'products_synced':
      return { ...state, items: reconcileItems(state.items, action).items }
    case 'coupon_applied':
      return { ...state, couponCode: action.code }
    case 'coupon_removed':
      return { ...state, couponCode: null }
    case 'cleared':
      return { ...state, items: [], couponCode: null }
    case 'panel_opened':
      return { ...state, isPanelOpen: true }
    case 'panel_closed':
      return { ...state, isPanelOpen: false }
    default:
      throw new Error(`Unknown cart action: ${action.type}`)
  }
}
