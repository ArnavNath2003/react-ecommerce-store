import { Link } from 'react-router'
import { useCart } from '../../context/CartContext'
import { categoryName } from '../../lib/categories'
import { stockState } from '../../lib/pricing'
import Button from '../ui/Button'
import Badge from './Badge'
import Price from './Price'
import ProductArt from './ProductArt'
import Rating from './Rating'
import StockNote from './StockNote'
import WishlistButton from './WishlistButton'

/**
 * A product in a grid. The whole card is one link (the product name, stretched over the card
 * with a pseudo-element); the two buttons sit above that link and stay separately clickable.
 */
export default function ProductCard({ product }) {
  const cart = useCart()
  const state = stockState(product)

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-shadow hover:shadow-card">
      <ProductArt art={product.art} className="block aspect-square w-full" />
      {product.badge && <Badge className="absolute top-3 left-3">{product.badge}</Badge>}
      <WishlistButton product={product} className="absolute top-2 right-2 z-10" />

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
          {categoryName(product.category)}
        </p>
        <h3 className="leading-snug font-bold">
          <Link
            to={`/product/${product.slug}`}
            className="underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {product.name}
          </Link>
        </h3>
        <Rating rating={product.rating} count={product.ratingCount} />
        <Price product={product} />
        {state !== 'in' && <StockNote product={product} className="text-xs" />}
        <div className="mt-auto pt-2">
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            className="relative z-10"
            disabled={state === 'out'}
            aria-label={state === 'out' ? undefined : `Add ${product.name} to cart`}
            onClick={() => cart.add(product)}
          >
            {state === 'out' ? 'Out of stock' : 'Add to cart'}
          </Button>
        </div>
      </div>
    </article>
  )
}
