import { Link, useLocation } from 'react-router'
import { CATEGORIES } from '../../lib/categories'
import { cx } from '../../lib/cx'
import { parseShopParams, shopPath } from '../../lib/shopParams'

/**
 * The row of shop links under the header on wide screens. It scrolls away with the page.
 * The link for the category being viewed is marked as the current page.
 */
export default function MainNav() {
  const location = useLocation()
  const onShopPage = location.pathname === '/shop'
  const currentCategory = parseShopParams(new URLSearchParams(location.search)).category
  const links = [
    { label: 'Shop all', to: '/shop', isCurrent: onShopPage && currentCategory === '' },
    ...CATEGORIES.map((category) => ({
      label: category.name,
      to: shopPath({ category: category.slug }),
      isCurrent: onShopPage && currentCategory === category.slug,
    })),
  ]

  return (
    <nav aria-label="Main" className="hidden border-b border-line lg:block">
      <ul className="page-container flex gap-7">
        {links.map(({ label, to, isCurrent }) => (
          <li key={to}>
            <Link
              to={to}
              aria-current={isCurrent ? 'page' : undefined}
              className={cx(
                'block border-b-2 px-0.5 py-3 text-sm font-semibold hover:text-primary',
                isCurrent ? 'border-primary text-primary' : 'border-transparent',
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
