import { useCart } from '../../context/CartContext'
import { pluralise } from '../../lib/format'
import ButtonLink from '../ui/ButtonLink'
import EmptyState from '../ui/EmptyState'
import SlideOver from '../ui/SlideOver'
import CartLineItem from './CartLineItem'
import OrderSummary from './OrderSummary'
import ShippingNote from './ShippingNote'

/** The cart as a panel that slides over the page, opened from the header's cart button. */
export default function CartPanel() {
  const cart = useCart()
  const { items, totals, isPanelOpen, closePanel } = cart
  const isEmpty = items.length === 0

  const footer = isEmpty ? null : (
    <div className="space-y-4">
      <OrderSummary totals={totals} />
      <div className="grid grid-cols-2 gap-3">
        <ButtonLink to="/cart" variant="secondary" onClick={closePanel}>
          View cart
        </ButtonLink>
        <ButtonLink to="/checkout" onClick={closePanel}>
          Checkout
        </ButtonLink>
      </div>
    </div>
  )

  return (
    <SlideOver open={isPanelOpen} onClose={closePanel} title="Your cart" footer={footer}>
      {isEmpty ? (
        <EmptyState icon="bag" title="Your cart is empty">
          <p>Add something from the shop and it will show up here.</p>
          <ButtonLink to="/shop" onClick={closePanel}>
            Browse the shop
          </ButtonLink>
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{pluralise(totals.itemCount, 'item')}</p>
          <ShippingNote totals={totals} />
          <ul className="mt-1 divide-y divide-line">
            {items.map((item) => (
              <CartLineItem key={item.product.id} item={item} onNavigate={closePanel} />
            ))}
          </ul>
        </>
      )}
    </SlideOver>
  )
}
