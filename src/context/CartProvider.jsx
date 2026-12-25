import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { cartTotals, findCoupon, purchaseLimit } from '../lib/pricing'
import { createJsonStore } from '../lib/storage'
import { CartContext } from './CartContext'
import { CART_STORAGE_KEY, cartReducer, loadCart } from './cartReducer'
import { useToast } from './ToastContext'

export default function CartProvider({ storage, children }) {
  const { notify } = useToast()
  const store = useMemo(() => createJsonStore(storage), [storage])
  const [state, dispatch] = useReducer(cartReducer, store, loadCart)
  const { items, couponCode, isPanelOpen } = state

  useEffect(() => {
    store.write(CART_STORAGE_KEY, { items, couponCode })
  }, [store, items, couponCode])

  const totals = useMemo(() => cartTotals(items, couponCode), [items, couponCode])

  const quantityOf = useCallback(
    (productId) => items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [items],
  )

  const add = useCallback(
    (product, quantity = 1) => {
      const room = purchaseLimit(product) - quantityOf(product.id)
      if (room <= 0) {
        notify({
          tone: 'info',
          message: `Your cart already holds the maximum quantity of ${product.name}.`,
        })
        return
      }
      const added = Math.min(quantity, room)
      dispatch({ type: 'item_added', product, quantity: added })
      notify({
        message:
          added < quantity
            ? `Only ${added} more of ${product.name} could be added to your cart.`
            : `${product.name} added to your cart.`,
        action: { label: 'View cart', to: '/cart' },
      })
    },
    [quantityOf, notify],
  )

  const setQuantity = useCallback(
    (productId, quantity) => dispatch({ type: 'quantity_set', productId, quantity }),
    [],
  )
  const remove = useCallback((productId) => dispatch({ type: 'item_removed', productId }), [])
  const clear = useCallback(() => dispatch({ type: 'cleared' }), [])
  const syncProducts = useCallback(
    (products, missingIds) => dispatch({ type: 'products_synced', products, missingIds }),
    [],
  )

  /** Applies a coupon code and reports whether the shop knows it. */
  const applyCoupon = useCallback((code) => {
    const coupon = findCoupon(code)
    if (coupon) dispatch({ type: 'coupon_applied', code: coupon.code })
    return Boolean(coupon)
  }, [])
  const removeCoupon = useCallback(() => dispatch({ type: 'coupon_removed' }), [])

  const openPanel = useCallback(() => dispatch({ type: 'panel_opened' }), [])
  const closePanel = useCallback(() => dispatch({ type: 'panel_closed' }), [])

  const value = useMemo(
    () => ({
      items,
      couponCode,
      totals,
      isPanelOpen,
      quantityOf,
      add,
      setQuantity,
      remove,
      clear,
      syncProducts,
      applyCoupon,
      removeCoupon,
      openPanel,
      closePanel,
    }),
    [
      items,
      couponCode,
      totals,
      isPanelOpen,
      quantityOf,
      add,
      setQuantity,
      remove,
      clear,
      syncProducts,
      applyCoupon,
      removeCoupon,
      openPanel,
      closePanel,
    ],
  )

  return <CartContext value={value}>{children}</CartContext>
}
