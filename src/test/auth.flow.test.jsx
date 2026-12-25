import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  DEMO_CUSTOMER,
  currentLocation,
  inMain,
  renderApp,
  seedCart,
  signInBeforeStart,
} from './renderApp'

async function signInWithDemoAccount(user) {
  await user.click(screen.getByRole('button', { name: 'Fill in these details' }))
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('pages that need sign-in', () => {
  it.each(['/checkout', '/orders', '/orders/o_123', '/orders/o_123/confirmation'])(
    'send a visitor from %s to the sign-in page and remember the address',
    async (path) => {
      renderApp(path)

      await screen.findByRole('heading', { level: 1, name: 'Sign in' })
      expect(currentLocation()).toBe(`/signin?next=${encodeURIComponent(path)}`)
      expect(inMain().getByText(/You will go straight back to where you were/)).toBeInTheDocument()
    },
  )

  it('bring the visitor back to checkout after signing in', async () => {
    seedCart([['snake-plant', 1]])
    const { user } = renderApp('/checkout')
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    await signInWithDemoAccount(user)

    await screen.findByRole('heading', { level: 1, name: 'Checkout' })
    expect(currentLocation()).toBe('/checkout')
    expect(screen.getByText('Signed in as Asha Verma.')).toBeInTheDocument()
  })

  it('bring the visitor back with the query string intact', async () => {
    const { user } = renderApp('/orders?page=2')
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    await signInWithDemoAccount(user)

    await screen.findByRole('heading', { level: 1, name: 'Your orders' })
    expect(currentLocation()).toBe('/orders?page=2')
  })

  it('open directly for a customer whose session was saved', async () => {
    await signInBeforeStart()
    renderApp('/orders')

    await screen.findByRole('heading', { level: 1, name: 'Your orders' })
    expect(currentLocation()).toBe('/orders')
  })

  it('carry the return address over to the register page', async () => {
    const { user } = renderApp('/checkout')
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    await user.click(inMain().getByRole('link', { name: 'Create an account' }))

    expect(currentLocation()).toBe('/register?next=%2Fcheckout')
  })
})

describe('signing in', () => {
  it('goes to the home page when no other page was asked for', async () => {
    const { user } = renderApp('/signin')

    await signInWithDemoAccount(user)

    await screen.findByRole('heading', { level: 1, name: /Plants and desk goods/ })
    expect(currentLocation()).toBe('/')
    expect(screen.getByRole('button', { name: 'Asha' })).toBeInTheDocument()
  })

  it('never follows a return address that leaves the app', async () => {
    const { user } = renderApp('/signin?next=https://example.com/steal')

    await signInWithDemoAccount(user)

    await screen.findByRole('heading', { level: 1, name: /Plants and desk goods/ })
    expect(currentLocation()).toBe('/')
  })

  it('asks for both fields before it tries', async () => {
    const { user } = renderApp('/signin')

    await user.click(await screen.findByRole('button', { name: 'Sign in' }))

    expect(inMain().getByText('Enter your email address.')).toBeInTheDocument()
    expect(inMain().getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
  })

  it('reports a wrong password without saying which part was wrong', async () => {
    const { user } = renderApp('/signin')

    await user.type(await screen.findByLabelText('Email'), DEMO_CUSTOMER.email)
    await user.type(screen.getByLabelText('Password'), 'not-the-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is not correct.',
    )
    expect(currentLocation()).toBe('/signin')
  })

  it('sends a signed-in customer away from the sign-in page', async () => {
    await signInBeforeStart()
    renderApp('/signin?next=%2Fwishlist')

    await screen.findByRole('heading', { level: 1, name: 'Your wishlist' })
  })

  it('signs out from the account menu and locks the protected pages again', async () => {
    await signInBeforeStart()
    const { user } = renderApp('/orders')
    await screen.findByRole('heading', { level: 1, name: 'Your orders' })

    await user.click(screen.getByRole('button', { name: 'Asha' }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('You are signed out.')).toBeInTheDocument()
    // The route change runs as a transition, so it can land a moment after the toast.
    await screen.findByRole('heading', { level: 1, name: /Plants and desk goods/ })
    expect(currentLocation()).toBe('/')
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument()
    expect(window.localStorage.getItem('leaf-ledger:session')).toBeNull()
  })
})

describe('registering', () => {
  async function fillRegistration(user, { name, email, password }) {
    await user.type(await screen.findByLabelText('Name'), name)
    await user.type(screen.getByLabelText('Email'), email)
    await user.type(screen.getByLabelText('Password'), password)
  }

  it('checks every field and focuses the first problem', async () => {
    const { user } = renderApp('/register')

    await user.click(await screen.findByRole('button', { name: 'Create account' }))

    expect(inMain().getByText('Enter your name.')).toBeInTheDocument()
    expect(inMain().getByText('Enter your email address.')).toBeInTheDocument()
    expect(
      inMain().getByText('Use at least 8 characters, with a letter and a digit.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveFocus()
  })

  it('refuses a malformed email address and a weak password', async () => {
    const { user } = renderApp('/register')
    await fillRegistration(user, {
      name: 'Ravi Kumar',
      email: 'ravi@example',
      password: 'password',
    })

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByLabelText('Email')).toBeInvalid()
    expect(inMain().getByText(/Enter a valid email address/)).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInvalid()
    expect(currentLocation()).toBe('/register')
  })

  it('refuses an email address that already has an account', async () => {
    const { user } = renderApp('/register')
    await fillRegistration(user, {
      name: 'Asha Again',
      email: DEMO_CUSTOMER.email,
      password: 'Planter42',
    })

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists.',
    )
    expect(screen.getByLabelText('Email')).toBeInvalid()
  })

  it('creates the account, signs in and stores the password only as a salted hash', async () => {
    const { user } = renderApp('/register?next=%2Fwishlist')
    await fillRegistration(user, {
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      password: 'Planter42',
    })

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await screen.findByRole('heading', { level: 1, name: 'Your wishlist' })
    expect(screen.getByText('Welcome, Ravi Kumar. Your account is ready.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ravi' })).toBeInTheDocument()

    const savedText = window.localStorage.getItem('leaf-ledger:users')
    expect(savedText).not.toContain('Planter42')
    const ravi = JSON.parse(savedText).find((saved) => saved.email === 'ravi@example.com')
    expect(ravi).toMatchObject({ name: 'Ravi Kumar', role: 'customer' })
    expect(ravi.passwordHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('tells visitors that these are demo accounts', async () => {
    renderApp('/register')

    expect(await screen.findByRole('note')).toHaveTextContent(
      /Demo accounts only.*salted SHA-256 hash.*not real security/,
    )
  })
})
