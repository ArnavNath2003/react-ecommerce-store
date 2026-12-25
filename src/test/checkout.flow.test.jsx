import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createLocalAdapter } from '../services/localAdapter'
import {
  VALID_ADDRESS,
  currentLocation,
  inMain,
  readTotals,
  renderApp,
  seedCart,
  signInBeforeStart,
} from './renderApp'

const PHONE_ERROR = 'Enter a 10-digit phone number, digits only.'
const PINCODE_ERROR = 'Enter the 6-digit pincode.'

async function openCheckout(lines = [['snake-plant', 2]], couponCode = null) {
  await signInBeforeStart()
  seedCart(lines, couponCode)
  const app = renderApp('/checkout')
  await screen.findByRole('heading', { level: 1, name: 'Checkout' })
  return app
}

async function fillAddress(user, overrides = {}) {
  const values = { ...VALID_ADDRESS, ...overrides }
  const textFields = {
    'Phone number': values.phone,
    Pincode: values.pincode,
    'House number and street': values.line1,
    City: values.city,
  }
  for (const [label, value] of Object.entries(textFields)) {
    const input = screen.getByLabelText(label)
    await user.clear(input)
    if (value) await user.type(input, value)
  }
  await user.selectOptions(screen.getByLabelText('State'), values.state)
}

function placeOrderButton() {
  return screen.getByRole('button', { name: /^Place order/ })
}

describe('the checkout form', () => {
  it('starts with the name of the customer and the order summary', async () => {
    await openCheckout([['snake-plant', 2]], 'WELCOME10')

    expect(screen.getByLabelText('Full name')).toHaveValue('Asha Verma')
    expect(inMain().getByText('Signed in as asha@leafledger.example')).toBeInTheDocument()
    expect(readTotals(inMain())).toEqual({
      Subtotal: '₹1,098',
      'Coupon WELCOME10': '−₹110',
      Shipping: '₹79',
      Total: '₹1,067',
    })
    expect(placeOrderButton()).toHaveTextContent('Place order · ₹1,067')
  })

  it('offers one payment step, marked as a demo, and asks for no payment details', async () => {
    await openCheckout()

    expect(screen.getByRole('radio', { name: /Pay on delivery \(demo\)/ })).toBeChecked()
    expect(screen.getAllByRole('radio')).toHaveLength(1)
    const form = within(placeOrderButton().closest('form'))
    const fieldNames = form.getAllByRole('textbox').map((input) => input.name)
    expect(fieldNames).toEqual(['fullName', 'phone', 'pincode', 'line1', 'line2', 'city'])
    expect(form.getAllByRole('combobox').map((select) => select.name)).toEqual(['state'])
  })

  it('explains every problem, focuses the first one and places no order', async () => {
    const { user, api } = await openCheckout()

    await user.click(placeOrderButton())

    expect(screen.getByLabelText('Phone number')).toHaveFocus()
    expect(screen.getByLabelText('Phone number')).toBeInvalid()
    expect(screen.getByLabelText('Phone number')).toHaveAccessibleDescription(
      expect.stringContaining(PHONE_ERROR),
    )
    for (const message of [
      PHONE_ERROR,
      PINCODE_ERROR,
      'Enter the house number and street.',
      'Enter the city.',
      'Choose the state.',
    ]) {
      expect(inMain().getByText(message)).toBeInTheDocument()
    }
    expect(screen.getByLabelText('Full name')).toBeValid()
    expect(screen.getByLabelText(/Area or landmark/)).toBeValid()
    expect(currentLocation()).toBe('/checkout')
    expect((await api.listOrders()).total).toBe(0)
  })

  it('accepts only a 10-digit phone number', async () => {
    const { user } = await openCheckout()
    const phone = screen.getByLabelText('Phone number')

    await user.type(phone, '98765')
    await user.tab()
    expect(inMain().getByText(PHONE_ERROR)).toBeInTheDocument()

    await user.type(phone, '43210')
    expect(inMain().queryByText(PHONE_ERROR)).not.toBeInTheDocument()
    expect(phone).toBeValid()

    await user.type(phone, '9')
    expect(inMain().getByText(PHONE_ERROR)).toBeInTheDocument()
  })

  it('accepts only a 6-digit pincode', async () => {
    const { user } = await openCheckout()
    const pincode = screen.getByLabelText('Pincode')

    await user.type(pincode, '56000')
    await user.tab()
    expect(inMain().getByText(PINCODE_ERROR)).toBeInTheDocument()

    await user.type(pincode, '1')
    expect(inMain().queryByText(PINCODE_ERROR)).not.toBeInTheDocument()

    await user.clear(pincode)
    await user.type(pincode, '56OOO1')
    expect(inMain().getByText(PINCODE_ERROR)).toBeInTheDocument()
  })

  it('shows a message instead of the form when the cart is empty', async () => {
    await openCheckout([])

    expect(inMain().getByText('There is nothing to check out')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Place order/ })).not.toBeInTheDocument()
  })
})

describe('placing an order', () => {
  it('shows the confirmation with an order number, empties the cart and reduces the stock', async () => {
    const { user, api } = await openCheckout([['snake-plant', 2]], 'WELCOME10')
    await fillAddress(user)

    await user.click(placeOrderButton())

    await screen.findByRole('heading', { level: 1, name: 'Thank you. Your order is placed.' })
    expect(inMain().getByText('LL-000001')).toBeInTheDocument()
    expect(currentLocation()).toMatch(/^\/orders\/[^/]+\/confirmation$/)
    expect(readTotals(inMain())).toEqual({
      Subtotal: '₹1,098',
      'Coupon WELCOME10': '−₹110',
      Shipping: '₹79',
      Total: '₹1,067',
    })
    expect(inMain().getByText('12 Lake View Road')).toBeInTheDocument()
    expect(inMain().getByText('Bengaluru, Karnataka 560001')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeInTheDocument()
    expect(window.localStorage.getItem('leaf-ledger:cart')).toBe('{"items":[],"couponCode":null}')
    expect((await api.getProduct('snake-plant')).product.stock).toBe(32)

    const { items } = await api.listOrders()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ orderNumber: 'LL-000001', status: 'placed', total: 1067 })
    expect(items[0].shippingAddress).toEqual(VALID_ADDRESS)
  })

  it('reports that a product sold out while the form was being filled in', async () => {
    const { user, api } = await openCheckout([['desert-cactus', 2]])
    await fillAddress(user)

    // Someone else, here a second tab of the same browser, buys all three cacti first.
    await api.placeOrder({
      items: [{ productId: 'p04', quantity: 3 }],
      shippingAddress: VALID_ADDRESS,
    })
    await user.click(placeOrderButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Desert Cactus is out of stock.')
    expect(currentLocation()).toBe('/checkout')
    expect((await api.listOrders()).total).toBe(1)
  })

  it('cuts the cart down to the stock that is left when checkout opens', async () => {
    await signInBeforeStart()
    await createLocalAdapter({ storage: window.localStorage }).placeOrder({
      items: [{ productId: 'p04', quantity: 2 }],
      shippingAddress: VALID_ADDRESS,
    })

    seedCart([['desert-cactus', 3]])
    renderApp('/checkout')

    expect(
      await screen.findByText(/Your cart was updated to match current prices and stock/),
    ).toBeInTheDocument()
    expect(inMain().getByText('1 × ₹349')).toBeInTheDocument()
    expect(readTotals(inMain()).Total).toBe('₹428')
  })
})

describe('order history', () => {
  async function placeOrderBeforeStart(items) {
    await signInBeforeStart()
    const api = createLocalAdapter({ storage: window.localStorage })
    return (await api.placeOrder({ items, shippingAddress: VALID_ADDRESS })).order
  }

  it('lists the orders and opens one with its status timeline', async () => {
    await placeOrderBeforeStart([{ productId: 'p01', quantity: 1 }])
    await placeOrderBeforeStart([{ productId: 'p22', quantity: 2 }])
    const { user } = renderApp('/orders')

    const links = await screen.findAllByRole('link', { name: /^Order LL-/ })
    expect(links.map((link) => link.textContent)).toEqual(['Order LL-000002', 'Order LL-000001'])

    await user.click(links[1])

    await screen.findByRole('heading', { level: 1, name: 'Order LL-000001' })
    const steps = within(screen.getByRole('region', { name: 'Status' })).getAllByRole('listitem')
    expect(steps).toHaveLength(4)
    expect(steps[0]).toHaveTextContent(/^Placed/)
    expect(steps[0]).toHaveAttribute('aria-current', 'step')
    expect(steps.slice(1).map((step) => step.textContent)).toEqual([
      'PackedNot yet',
      'ShippedNot yet',
      'DeliveredNot yet',
    ])
    expect(readTotals(inMain())).toEqual({ Subtotal: '₹549', Shipping: '₹79', Total: '₹628' })
  })

  it('cancels a placed order after asking once more, and puts the stock back', async () => {
    const order = await placeOrderBeforeStart([{ productId: 'p04', quantity: 2 }])
    const { user, api } = renderApp(`/orders/${order.id}`)
    await screen.findByRole('heading', { level: 1, name: 'Order LL-000001' })
    expect((await api.getProduct('desert-cactus')).product.stock).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Cancel order' }))
    await user.click(screen.getByRole('button', { name: 'Keep the order' }))
    expect((await api.getOrder(order.id)).order.status).toBe('placed')

    await user.click(screen.getByRole('button', { name: 'Cancel order' }))
    await user.click(screen.getByRole('button', { name: 'Yes, cancel the order' }))

    expect(await screen.findByText('Order LL-000001 is cancelled.')).toBeInTheDocument()
    expect(inMain().getAllByText('Cancelled')).toHaveLength(2) // the status label and the timeline
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument()
    expect((await api.getProduct('desert-cactus')).product.stock).toBe(3)
  })

  it('says so when the order does not exist or belongs to someone else', async () => {
    await signInBeforeStart()
    renderApp('/orders/o_unknown')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'We could not find that order' }),
    ).toBeInTheDocument()
  })

  it('says so when the page number is past the last page of orders', async () => {
    await placeOrderBeforeStart([{ productId: 'p01', quantity: 1 }])
    renderApp('/orders?page=4')

    expect(await screen.findByText('This page is empty')).toBeInTheDocument()
    expect(inMain().getByRole('link', { name: 'Go to the first page' })).toHaveAttribute(
      'href',
      '/orders',
    )
  })

  it('shows an empty state before the first order', async () => {
    await signInBeforeStart()
    renderApp('/orders')

    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Browse the shop' }),
    ).toHaveAttribute('href', '/shop')
  })
})
