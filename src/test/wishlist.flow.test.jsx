import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { inMain, renderApp } from './renderApp'

function savedSlugs() {
  return JSON.parse(window.localStorage.getItem('leaf-ledger:wishlist'))
}

describe('the wishlist', () => {
  it('saves a product with the heart on its card and counts it in the header', async () => {
    const { user } = renderApp('/shop?category=stationery')
    const heart = await screen.findByRole('button', { name: 'Save Dot Grid Notebook to wishlist' })
    expect(heart).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('link', { name: 'Wishlist, 0 items' })).toBeInTheDocument()

    await user.click(heart)

    expect(heart).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: 'Wishlist, 1 item' })).toBeInTheDocument()
    expect(savedSlugs()).toEqual(['dot-grid-notebook'])
  })

  it('lists the saved products and takes one off again', async () => {
    window.localStorage.setItem(
      'leaf-ledger:wishlist',
      JSON.stringify(['arc-desk-lamp', 'stoneware-mug']),
    )
    const { user } = renderApp('/wishlist')

    expect(await screen.findByRole('link', { name: 'Arc Desk Lamp' })).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Stoneware Mug' })).toBeInTheDocument()
    expect(inMain().getByText('2 saved products, kept in this browser.')).toBeInTheDocument()

    await user.click(inMain().getByRole('button', { name: 'Save Arc Desk Lamp to wishlist' }))

    expect(inMain().queryByRole('link', { name: 'Arc Desk Lamp' })).not.toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Stoneware Mug' })).toBeInTheDocument()
    expect(savedSlugs()).toEqual(['stoneware-mug'])
  })

  it('can move a saved product into the cart', async () => {
    window.localStorage.setItem('leaf-ledger:wishlist', JSON.stringify(['stoneware-mug']))
    const { user } = renderApp('/wishlist')

    await user.click(await screen.findByRole('button', { name: 'Add Stoneware Mug to cart' }))

    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument()
  })

  it('keeps the heart on the product page in step with the list', async () => {
    const { user } = renderApp('/product/snake-plant')
    await screen.findByRole('heading', { level: 1, name: 'Snake Plant' })
    const details = within(screen.getByRole('main'))

    await user.click(details.getAllByRole('button', { name: 'Save Snake Plant to wishlist' })[0])
    await user.click(screen.getByRole('link', { name: 'Wishlist, 1 item' }))

    await screen.findByRole('heading', { level: 1, name: 'Your wishlist' })
    expect(await screen.findByRole('link', { name: 'Snake Plant' })).toBeInTheDocument()
  })

  it('takes off a saved product that is no longer sold, so the counts agree', async () => {
    window.localStorage.setItem(
      'leaf-ledger:wishlist',
      JSON.stringify(['arc-desk-lamp', 'retired-product']),
    )
    renderApp('/wishlist')
    expect(screen.getByRole('link', { name: 'Wishlist, 2 items' })).toBeInTheDocument()

    expect(
      await screen.findByText(
        'A saved product is no longer sold, so it was taken off your wishlist.',
      ),
    ).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Arc Desk Lamp' })).toBeInTheDocument()
    expect(inMain().getByText('1 saved product, kept in this browser.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Wishlist, 1 item' })).toBeInTheDocument()
    expect(savedSlugs()).toEqual(['arc-desk-lamp'])
  })

  it('ends on the empty state when none of the saved products is sold any more', async () => {
    window.localStorage.setItem('leaf-ledger:wishlist', JSON.stringify(['retired-product']))
    renderApp('/wishlist')

    expect(await screen.findByText('Nothing saved yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Wishlist, 0 items' })).toBeInTheDocument()
  })

  it('shows an empty state when nothing is saved', async () => {
    renderApp('/wishlist')

    expect(await screen.findByText('Nothing saved yet')).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Browse the shop' })).toHaveAttribute('href', '/shop')
  })
})
