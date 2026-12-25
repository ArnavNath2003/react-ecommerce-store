import { useEffect, useEffectEvent } from 'react'
import { useApi } from '../context/ApiContext'
import { useCart } from '../context/CartContext'
import { reconcileItems } from '../context/cartReducer'
import { useToast } from '../context/ToastContext'

/**
 * Re-reads the products in the cart when the calling screen mounts. The cart keeps a copy of
 * each product, and that copy goes stale when a price or stock level changes after the item
 * was added. If anything had to be adjusted, the visitor is told.
 */
export function useCartSync() {
  const api = useApi()
  const { items, syncProducts } = useCart()
  const { notify } = useToast()

  const sync = useEffectEvent(async () => {
    if (items.length === 0) return
    try {
      const results = await Promise.all(
        items.map(({ product }) =>
          api.getProduct(product.slug).then(
            (response) => response.product,
            (error) => {
              if (error.code === 'NOT_FOUND') return { missingId: product.id }
              throw error
            },
          ),
        ),
      )
      const update = {
        products: results.filter((result) => !result.missingId),
        missingIds: results.flatMap((result) => result.missingId ?? []),
      }
      syncProducts(update.products, update.missingIds)
      if (reconcileItems(items, update).changed) {
        notify({
          tone: 'info',
          message: 'Your cart was updated to match current prices and stock.',
        })
      }
    } catch {
      // The products could not be re-read. The saved cart stays as it is; placing the
      // order checks stock again in any case.
    }
  })

  useEffect(() => {
    sync()
  }, [])
}
