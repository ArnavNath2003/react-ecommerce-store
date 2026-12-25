import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { inMain, readTotals, renderApp, seedCart } from './renderApp'

async function openProduct(slug, name) {
  const app = renderApp(`/product/${slug}`)
  await screen.findByRole('heading', { level: 1, name })
  return app
}

function cartPanel() {
  return within(screen.getByRole('dialog', { name: 'Your cart' }))
}

describe('adding to the cart', () => {
  it('adds the chosen quantity, confirms it with a toast and updates the header count', async () => {
    const { user } = await openProduct('snake-plant', 'Snake Plant')
    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Increase quantity of Snake Plant' }))
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByText('Snake Plant added to your cart.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeInTheDocument()
    expect(inMain().getByText(/2 already in your cart/)).toBeInTheDocument()
  })

  it('shows the totals in the cart panel and recalculates them when the quantity changes', async () => {
    const { user } = await openProduct('snake-plant', 'Snake Plant')
    await user.click(screen.getByRole('button', { name: 'Increase quantity of Snake Plant' }))
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    await user.click(screen.getByRole('button', { name: 'Cart, 2 items' }))

    expect(cartPanel().getByRole('link', { name: 'Snake Plant' })).toBeInTheDocument()
    expect(cartPanel().getByText('This order ships free.')).toBeInTheDocument()
    expect(readTotals(cartPanel())).toEqual({
      Subtotal: '₹1,098',
      Shipping: 'Free',
      Total: '₹1,098',
    })

    await user.click(cartPanel().getByRole('button', { name: 'Decrease quantity of Snake Plant' }))

    expect(cartPanel().getByText('Add ₹450 more for free shipping.')).toBeInTheDocument()
    expect(readTotals(cartPanel())).toEqual({ Subtotal: '₹549', Shipping: '₹79', Total: '₹628' })
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument()
  })

  it('adds one from a product card in the shop', async () => {
    const { user } = renderApp('/shop')

    await user.click(await screen.findByRole('button', { name: 'Add Oak Planter Stand to cart' }))

    expect(screen.getByText('Oak Planter Stand added to your cart.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument()
  })

  it('closes the cart panel with its close button', async () => {
    const { user } = await openProduct('snake-plant', 'Snake Plant')

    await user.click(screen.getByRole('button', { name: 'Cart, 0 items' }))
    expect(cartPanel().getByText('Your cart is empty')).toBeInTheDocument()

    await user.click(cartPanel().getByRole('button', { name: 'Close your cart' }))
    expect(screen.queryByRole('dialog', { name: 'Your cart' })).not.toBeInTheDocument()
  })

  it('keeps keyboard focus inside the open cart panel', async () => {
    seedCart([['snake-plant', 1]])
    const { user } = await openProduct('snake-plant', 'Snake Plant')
    await user.click(screen.getByRole('button', { name: 'Cart, 1 item' }))
    const close = cartPanel().getByRole('button', { name: 'Close your cart' })
    const checkout = cartPanel().getByRole('link', { name: 'Checkout' })

    checkout.focus()
    await user.tab()
    expect(close).toHaveFocus()

    await user.tab({ shift: true })
    expect(checkout).toHaveFocus()
  })
})

describe('quantity limits', () => {
  it('stops at the stock when fewer than ten are left', async () => {
    const { user } = await openProduct('desert-cactus', 'Desert Cactus')
    const increase = screen.getByRole('button', { name: 'Increase quantity of Desert Cactus' })
    expect(inMain().getByText('Low stock: only 3 left')).toBeInTheDocument()

    await user.click(increase)
    await user.click(increase)

    expect(increase).toBeDisabled()
    expect(inMain().getByText('That is all 3 we have in stock.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument()
    expect(inMain().getByText(/You have 3 in your cart/)).toBeInTheDocument()
  })

  it('counts what is already in the cart towards the limit', async () => {
    seedCart([['desert-cactus', 2]])
    const { user } = await openProduct('desert-cactus', 'Desert Cactus')

    expect(
      screen.getByRole('button', { name: 'Increase quantity of Desert Cactus' }),
    ).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeInTheDocument()
  })

  it('stops at ten of one product in the cart', async () => {
    seedCart([['snake-plant', 9]])
    const { user } = renderApp('/cart')
    const increase = await screen.findByRole('button', { name: 'Increase quantity of Snake Plant' })

    await user.click(increase)

    expect(increase).toBeDisabled()
    expect(inMain().getByText('The limit is 10 per order.')).toBeInTheDocument()
    expect(readTotals(inMain()).Subtotal).toBe('₹5,490')
  })

  it('offers no way to buy a product that is out of stock', async () => {
    await openProduct('peace-lily', 'Peace Lily')

    expect(inMain().getAllByText('Out of stock')).not.toHaveLength(0)
    expect(inMain().getByRole('button', { name: 'Out of stock' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument()
  })
})

describe('the cart page', () => {
  it('applies WELCOME10, and charges shipping again when the discount ends free shipping', async () => {
    seedCart([['snake-plant', 2]])
    const { user } = renderApp('/cart')
    await screen.findByRole('heading', { level: 1, name: 'Your cart' })
    expect(readTotals(inMain())).toEqual({ Subtotal: '₹1,098', Shipping: 'Free', Total: '₹1,098' })

    await user.type(screen.getByLabelText('Coupon code'), 'welcome10')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(inMain().getByText('WELCOME10')).toBeInTheDocument()
    expect(readTotals(inMain())).toEqual({
      Subtotal: '₹1,098',
      'Coupon WELCOME10': '−₹110',
      Shipping: '₹79',
      Total: '₹1,067',
    })
    expect(inMain().getByText('Add ₹11 more for free shipping.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove coupon' }))

    expect(readTotals(inMain())).toEqual({ Subtotal: '₹1,098', Shipping: 'Free', Total: '₹1,098' })
  })

  it('turns down a coupon code it does not know', async () => {
    seedCart([['snake-plant', 1]])
    const { user } = renderApp('/cart')

    await user.type(await screen.findByLabelText('Coupon code'), 'FREESTUFF')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(inMain().getByText('That code is not valid.')).toBeInTheDocument()
    expect(screen.getByLabelText('Coupon code')).toBeInvalid()
    expect(readTotals(inMain())).toEqual({ Subtotal: '₹549', Shipping: '₹79', Total: '₹628' })
  })

  it('removes a line and ends on the empty cart', async () => {
    seedCart([
      ['snake-plant', 1],
      ['stoneware-mug', 2],
    ])
    const { user } = renderApp('/cart')
    await screen.findByRole('heading', { level: 1, name: 'Your cart' })
    expect(readTotals(inMain()).Subtotal).toBe('₹1,447')

    await user.click(screen.getByRole('button', { name: 'Remove Stoneware Mug' }))
    expect(readTotals(inMain())).toEqual({ Subtotal: '₹549', Shipping: '₹79', Total: '₹628' })

    await user.click(screen.getByRole('button', { name: 'Remove Snake Plant' }))
    expect(inMain().getByText('Your cart is empty')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeInTheDocument()
  })

  it('keeps the cart and its coupon for the next visit', async () => {
    const firstVisit = await openProduct('stoneware-mug', 'Stoneware Mug')
    await firstVisit.user.click(screen.getByRole('button', { name: 'Add to cart' }))
    firstVisit.unmount()

    seedCouponIntoSavedCart('WELCOME10')
    renderApp('/cart')

    expect(await screen.findByRole('link', { name: 'Stoneware Mug' })).toBeInTheDocument()
    expect(readTotals(inMain())).toEqual({
      Subtotal: '₹449',
      'Coupon WELCOME10': '−₹45',
      Shipping: '₹79',
      Total: '₹483',
    })
  })

  it('brings a saved cart up to date with the stock when the app starts', async () => {
    // Four cacti were saved in the cart, but only three are in stock.
    seedCart([['desert-cactus', 4]])
    renderApp('/cart')

    expect(
      await screen.findByText(/Your cart was updated to match current prices and stock/),
    ).toBeInTheDocument()
    expect(readTotals(inMain()).Subtotal).toBe('₹1,047')
    expect(screen.getByRole('button', { name: 'Cart, 3 items' })).toBeInTheDocument()
  })
})

function seedCouponIntoSavedCart(couponCode) {
  const saved = JSON.parse(window.localStorage.getItem('leaf-ledger:cart'))
  window.localStorage.setItem('leaf-ledger:cart', JSON.stringify({ ...saved, couponCode }))
}
