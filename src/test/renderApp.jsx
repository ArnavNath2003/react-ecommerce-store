import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import App from '../App'
import AppProviders from '../context/AppProviders'
import brand from '../data/brand.json'
import catalogue from '../data/catalogue.json'
import { createLocalAdapter } from '../services/localAdapter'

export const DEMO_CUSTOMER = brand.demoUsers.find((user) => user.role === 'customer')

export const VALID_ADDRESS = {
  fullName: 'Asha Verma',
  phone: '9876543210',
  line1: '12 Lake View Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
}

export function productBySlug(slug) {
  return catalogue.find((product) => product.slug === slug)
}

/** The router's navigate function, so that a test can press the browser's back button. */
const history = { navigate: null }

function LocationProbe() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    history.navigate = navigate
  }, [navigate])
  return (
    <span data-testid="location" hidden>
      {pathname + search}
    </span>
  )
}

/**
 * Renders the whole app at `route`, wired as main.jsx wires it, except that the router keeps
 * its history in memory and the local adapter answers without its artificial delay. Storage is
 * jsdom's localStorage, which the test setup empties after every test.
 */
export function renderApp(route = '/') {
  const storage = window.localStorage
  const api = createLocalAdapter({ storage })
  const user = userEvent.setup()
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders api={api} storage={storage}>
        <App />
        <LocationProbe />
      </AppProviders>
    </MemoryRouter>,
  )
  return { api, user, unmount: view.unmount }
}

/** Goes one step back in the router's history, as the browser's back button does. */
export async function goBack() {
  await act(async () => {
    await history.navigate(-1)
  })
}

/** The path and query string the router is on. */
export function currentLocation() {
  return screen.getByTestId('location').textContent
}

/** Queries limited to the page content, leaving out the header, the footer and the panels. */
export function inMain() {
  return within(screen.getByRole('main'))
}

/** Reads a totals list such as { Subtotal: '₹549', Shipping: '₹79', Total: '₹628' }. */
export function readTotals(scope) {
  const terms = scope.getAllByRole('term')
  const values = scope.getAllByRole('definition')
  return Object.fromEntries(
    terms.map((term, index) => [term.textContent, values[index].textContent]),
  )
}

/** Puts lines in the saved cart before the app starts, as if left there on an earlier visit. */
export function seedCart(lines, couponCode = null) {
  const items = lines.map(([slug, quantity]) => ({ product: productBySlug(slug), quantity }))
  window.localStorage.setItem('leaf-ledger:cart', JSON.stringify({ items, couponCode }))
}

/** Signs the demo customer in before the app starts, so a test can open a protected page. */
export async function signInBeforeStart() {
  const { email, password } = DEMO_CUSTOMER
  await createLocalAdapter({ storage: window.localStorage }).login({ email, password })
}
