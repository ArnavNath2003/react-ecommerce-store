import brand from '../data/brand.json'

const { rules } = brand

/** The coupon that matches a typed code (case and surrounding spaces are ignored), or null. */
export function findCoupon(code) {
  const wanted = String(code ?? '')
    .trim()
    .toUpperCase()
  return rules.coupons.find((coupon) => coupon.code === wanted) ?? null
}

/** The most of one product a customer may buy: what is in stock, capped by the per-item limit. */
export function purchaseLimit(product) {
  return Math.max(0, Math.min(product.stock, rules.maxQuantityPerItem))
}

/** 'out', 'low' (at or under the low-stock mark) or 'in'. */
export function stockState(product) {
  if (product.stock <= 0) return 'out'
  return product.stock <= rules.lowStockAt ? 'low' : 'in'
}

/** Why a quantity cannot go any higher, or null while it still can. */
export function quantityLimitNote(product, quantity) {
  if (quantity < purchaseLimit(product)) return null
  return product.stock <= rules.maxQuantityPerItem
    ? `That is all ${product.stock} we have in stock.`
    : `The limit is ${rules.maxQuantityPerItem} per order.`
}

/** Whole-number percentage saved against the compare-at price; 0 when there is nothing to compare. */
export function discountPercent(product) {
  const { price, compareAtPrice } = product
  if (!compareAtPrice || compareAtPrice <= price) return 0
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
}

/**
 * Totals for lines shaped { product: { price }, quantity }.
 * The coupon comes off the subtotal first; shipping is then charged unless what is left
 * reaches the free-shipping mark. An empty cart costs nothing.
 */
export function cartTotals(items, couponCode = null) {
  const subtotal = items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0)
  const itemCount = items.reduce((sum, { quantity }) => sum + quantity, 0)
  const coupon = findCoupon(couponCode)
  const discount = coupon ? Math.round((subtotal * coupon.value) / 100) : 0
  const afterDiscount = subtotal - discount
  const shipsFree = itemCount === 0 || afterDiscount >= rules.freeShippingOver
  const shipping = shipsFree ? 0 : rules.shippingFee

  return {
    itemCount,
    subtotal,
    discount,
    couponCode: coupon ? coupon.code : null,
    shipping,
    total: afterDiscount + shipping,
    amountToFreeShipping: shipsFree ? 0 : rules.freeShippingOver - afterDiscount,
  }
}
