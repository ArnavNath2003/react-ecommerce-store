import { Link } from 'react-router'
import { useApi } from '../../context/ApiContext'
import { useAuth } from '../../context/AuthContext'
import brand from '../../data/brand.json'
import { CATEGORIES } from '../../lib/categories'
import { shopPath } from '../../lib/shopParams'
import Logo from '../ui/Logo'

const AUTHOR = {
  name: 'Arnav Nath',
  handle: 'ArnavNath2003',
  url: 'https://github.com/ArnavNath2003',
}

const linkClass = 'underline-offset-4 hover:text-white hover:underline'

function LinkColumn({ title, links }) {
  return (
    <nav aria-label={`${title} links`}>
      <h2 className="text-sm font-bold tracking-wide text-white uppercase">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(({ label, to }) => (
          <li key={to}>
            <Link to={to} className={linkClass}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Shop links, the notice that everything here is sample data, and the author's credit. */
export default function Footer() {
  const api = useApi()
  const { user } = useAuth()
  const shopLinks = [
    { label: 'Shop all', to: '/shop' },
    ...CATEGORIES.map(({ slug, name }) => ({ label: name, to: shopPath({ category: slug }) })),
  ]
  const accountLinks = [
    ...(user ? [] : [{ label: 'Sign in', to: '/signin' }]),
    { label: 'Your orders', to: '/orders' },
    { label: 'Wishlist', to: '/wishlist' },
    { label: 'Cart', to: '/cart' },
  ]

  return (
    <footer className="on-dark mt-16 bg-primary-dark text-cream/85">
      <div className="page-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-md">
          <Logo className="text-white" />
          <p className="mt-4 text-sm">{brand.tagline}</p>
          <p className="mt-4 rounded-control border border-cream/25 px-4 py-3 text-sm font-medium text-white">
            {brand.demoNotice}
          </p>
        </div>
        <LinkColumn title="Shop" links={shopLinks} />
        <LinkColumn title="Account" links={accountLinks} />
      </div>

      <div className="border-t border-cream/15">
        <div className="page-container flex flex-col gap-2 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            Built by {AUTHOR.name} as a portfolio project.{' '}
            <a
              href={AUTHOR.url}
              className="font-semibold whitespace-nowrap text-white underline underline-offset-4"
            >
              GitHub: {AUTHOR.handle}
            </a>
          </p>
          <p>
            {api.mode === 'local'
              ? 'Local mode: your cart, account and orders are stored in this browser only.'
              : 'REST mode: accounts and orders are kept by the demo API.'}
          </p>
        </div>
      </div>
    </footer>
  )
}
