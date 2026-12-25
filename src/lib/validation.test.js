import { describe, expect, it } from 'vitest'
import {
  cleanAddress,
  hasErrors,
  validateAddress,
  validateRegistration,
  validateSignIn,
} from './validation'

const address = {
  fullName: 'Asha Verma',
  phone: '9876543210',
  line1: '12 Lake View Road',
  line2: '',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
}

describe('validateAddress', () => {
  it('accepts a complete address', () => {
    expect(validateAddress(address)).toEqual({})
    expect(hasErrors(validateAddress(address))).toBe(false)
  })

  it('does not require the second address line', () => {
    expect(validateAddress({ ...address, line2: undefined })).toEqual({})
  })

  it.each(['987654321', '98765432100', '98765 43210', '+919876543210', 'phone', ''])(
    'rejects the phone number "%s"',
    (phone) => {
      expect(validateAddress({ ...address, phone })).toEqual({
        phone: 'Enter a 10-digit phone number, digits only.',
      })
    },
  )

  it.each(['56000', '5600012', '56 0001', 'ABCDEF', ''])('rejects the pincode "%s"', (pincode) => {
    expect(validateAddress({ ...address, pincode })).toEqual({
      pincode: 'Enter the 6-digit pincode.',
    })
  })

  it('reports every missing field at once', () => {
    const errors = validateAddress({
      fullName: ' ',
      phone: '',
      line1: '',
      city: '',
      state: '',
      pincode: '',
    })
    expect(Object.keys(errors)).toEqual(['fullName', 'phone', 'line1', 'city', 'state', 'pincode'])
  })
})

describe('cleanAddress', () => {
  it('trims every field and leaves out an empty second line', () => {
    expect(cleanAddress({ ...address, fullName: '  Asha Verma ', line2: '   ' })).toEqual({
      fullName: 'Asha Verma',
      phone: '9876543210',
      line1: '12 Lake View Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
    })
  })

  it('keeps a second line that has text', () => {
    expect(cleanAddress({ ...address, line2: ' Near the lake ' }).line2).toBe('Near the lake')
  })
})

describe('validateRegistration', () => {
  const details = { name: 'Ravi Kumar', email: 'ravi@example.com', password: 'Planter42' }

  it('accepts valid details', () => {
    expect(validateRegistration(details)).toEqual({})
  })

  it.each(['short1', 'onlyletters', '1234567890', ''])('rejects the password "%s"', (password) => {
    expect(validateRegistration({ ...details, password })).toEqual({
      password: 'Use at least 8 characters, with a letter and a digit.',
    })
  })

  it.each(['ravi', 'ravi@', 'ravi@example', '@example.com', 'ravi kumar@example.com'])(
    'rejects the email "%s"',
    (email) => {
      expect(validateRegistration({ ...details, email })).toHaveProperty('email')
    },
  )

  it('requires a name', () => {
    expect(validateRegistration({ ...details, name: ' ' })).toEqual({ name: 'Enter your name.' })
  })
})

describe('validateSignIn', () => {
  it('requires an email address and a password', () => {
    expect(validateSignIn({ email: '', password: '' })).toEqual({
      email: 'Enter your email address.',
      password: 'Enter your password.',
    })
  })

  it('accepts any non-empty password, because only the account check can judge it', () => {
    expect(validateSignIn({ email: 'asha@leafledger.example', password: 'x' })).toEqual({})
  })
})
