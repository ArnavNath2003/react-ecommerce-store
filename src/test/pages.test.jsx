import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import brand from '../data/brand.json'
import { inMain, renderApp, signInBeforeStart } from './renderApp'

function metaDescription() {
  return document.querySelector('meta[name="description"]').getAttribute('content')
}

beforeEach(() => {
  // index.html provides this tag in the real app; the hook under test rewrites its content.
  const meta = document.createElement('meta')
  meta.name = 'description'
  document.head.append(meta)
})

afterEach(() => {
  document.querySelector('meta[name="description"]').remove()
})

describe('page titles and descriptions', () => {
  it.each([
    ['/', 'Leaf & Ledger | Plants and desk goods for calmer workspaces'],
    ['/shop', 'Shop all | Leaf & Ledger'],
    ['/shop?category=desk', 'Desk | Leaf & Ledger'],
    ['/shop?search=mug', 'Results for “mug” | Leaf & Ledger'],
    ['/cart', 'Your cart | Leaf & Ledger'],
    ['/wishlist', 'Your wishlist | Leaf & Ledger'],
    ['/signin', 'Sign in | Leaf & Ledger'],
    ['/register', 'Create an account | Leaf & Ledger'],
    ['/no/such/page', 'Page not found | Leaf & Ledger'],
  ])('%s is titled "%s"', async (route, title) => {
    renderApp(route)
    await waitFor(() => expect(document.title).toBe(title))
  })

  it('titles a product page with the product and describes it', async () => {
    renderApp('/product/arc-desk-lamp')

    await waitFor(() => expect(document.title).toBe('Arc Desk Lamp | Leaf & Ledger'))
    expect(metaDescription()).toBe('Warm light on an adjustable arm.')
  })

  it('titles the pages behind sign-in', async () => {
    await signInBeforeStart()
    renderApp('/orders')
    await waitFor(() => expect(document.title).toBe('Your orders | Leaf & Ledger'))
  })

  it('describes a category with its blurb and other pages with the demo statement', async () => {
    const { user } = renderApp('/shop?category=plants')
    await waitFor(() => expect(metaDescription()).toBe('Easy-care greens for desks and shelves.'))

    await user.click(screen.getByRole('link', { name: 'Wishlist, 0 items' }))
    await waitFor(() => expect(metaDescription()).toBe(brand.about))
  })
})

describe('the home page', () => {
  it('shows the hero, the promises from the business rules and the five categories', async () => {
    renderApp('/')

    expect(screen.getByRole('heading', { level: 1, name: brand.tagline })).toBeInTheDocument()
    expect(inMain().getByText('Free shipping from ₹999')).toBeInTheDocument()
    expect(inMain().getByText('Smaller orders ship for a flat ₹79.')).toBeInTheDocument()
    expect(inMain().getByText('10% off with WELCOME10')).toBeInTheDocument()
    expect(
      inMain().getByText('Cancel an order yourself while it is placed or packed.'),
    ).toBeInTheDocument()

    const categories = within(await screen.findByRole('region', { name: 'Shop by category' }))
    const tiles = await categories.findAllByRole('link')
    expect(tiles.map((tile) => tile.getAttribute('href'))).toEqual([
      '/shop?category=plants',
      '/shop?category=pots-planters',
      '/shop?category=desk',
      '/shop?category=stationery',
      '/shop?category=mugs-bottles',
    ])
    expect(tiles[0]).toHaveTextContent('Plants')
    expect(tiles[0]).toHaveTextContent('6 products')
  })

  it('lists four bestsellers and the four newest products', async () => {
    renderApp('/')

    const bestsellers = within(await screen.findByRole('region', { name: 'Bestsellers' }))
    const bestsellerNames = (await bestsellers.findAllByRole('heading', { level: 3 })).map(
      (heading) => heading.textContent,
    )
    expect(bestsellerNames).toEqual([
      'Dot Grid Notebook',
      'Trailing Money Plant',
      'Snake Plant',
      'Steel Water Bottle',
    ])
    expect(bestsellers.getAllByText('Bestseller')).toHaveLength(4)

    const newArrivals = within(screen.getByRole('region', { name: 'New arrivals' }))
    expect(
      newArrivals.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(['Oak Planter Stand', 'Monstera Deliciosa', 'Weekly Planner Pad', 'Walnut Pen Tray'])
  })
})

describe('the frame around every page', () => {
  it('states in the footer that this is a demo and credits the author', async () => {
    renderApp('/cart')
    const footer = within(screen.getByRole('contentinfo'))

    expect(footer.getByText(brand.demoNotice)).toBeInTheDocument()
    expect(footer.getByText(/Built by Arnav Nath/)).toBeInTheDocument()
    expect(footer.getByRole('link', { name: 'GitHub: ArnavNath2003' })).toHaveAttribute(
      'href',
      'https://github.com/ArnavNath2003',
    )
    expect(footer.getByText(/Local mode/)).toBeInTheDocument()
  })

  it('links to the shop and to each category from the header', async () => {
    renderApp('/')
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))

    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Shop all',
      'Plants',
      'Pots & Planters',
      'Desk',
      'Stationery',
      'Mugs & Bottles',
    ])
  })

  it('marks the category being viewed in the navigation', async () => {
    renderApp('/shop?category=stationery')
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))

    expect(nav.getByRole('link', { name: 'Stationery' })).toHaveAttribute('aria-current', 'page')
    expect(nav.getByRole('link', { name: 'Shop all' })).not.toHaveAttribute('aria-current')
  })

  it('opens the menu panel with the same links for small screens', async () => {
    const { user } = renderApp('/')

    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    const menu = within(screen.getByRole('dialog', { name: 'Menu' }))
    expect(menu.getByRole('link', { name: 'Pots & Planters' })).toHaveAttribute(
      'href',
      '/shop?category=pots-planters',
    )
    expect(menu.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()

    await user.click(menu.getByRole('link', { name: 'Desk' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
  })
})

describe('pages that are not there', () => {
  it('shows a 404 page for an unknown address', async () => {
    renderApp('/no/such/page')

    expect(
      screen.getByRole('heading', { level: 1, name: 'This page does not exist' }),
    ).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/')
  })

  it('says so when a product does not exist', async () => {
    renderApp('/product/umbrella')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'We could not find that product' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Product not found | Leaf & Ledger'))
  })
})

describe('the product page', () => {
  it('shows price, saving, stock, features, specifications and related products', async () => {
    renderApp('/product/snake-plant')
    await screen.findByRole('heading', { level: 1, name: 'Snake Plant' })

    expect(inMain().getByRole('img', { name: 'Illustration of Snake Plant' })).toBeInTheDocument()
    expect(inMain().getAllByText('Bestseller').length).toBeGreaterThan(0)
    expect(inMain().getAllByText('₹549').length).toBeGreaterThan(0)
    expect(inMain().getByText('₹649')).toBeInTheDocument()
    expect(inMain().getByText('15% off')).toBeInTheDocument()
    expect(inMain().getByText('In stock')).toBeInTheDocument()
    expect(inMain().getByText(/212 ratings \(sample data\)/)).toBeInTheDocument()
    expect(inMain().getByText('Water every 2 to 3 weeks')).toBeInTheDocument()

    const specs = within(inMain().getByRole('table'))
    expect(specs.getByRole('rowheader', { name: 'Care level' })).toBeInTheDocument()
    expect(specs.getByRole('cell', { name: 'Very easy' })).toBeInTheDocument()

    const related = within(await screen.findByRole('region', { name: 'More in Plants' }))
    const relatedNames = (await related.findAllByRole('heading', { level: 3 })).map(
      (heading) => heading.textContent,
    )
    expect(relatedNames).toHaveLength(4)
    expect(relatedNames).not.toContain('Snake Plant')
  })
})
