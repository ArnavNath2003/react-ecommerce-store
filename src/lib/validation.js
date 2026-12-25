const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\d{10}$/
const PINCODE = /^\d{6}$/
const HAS_LETTER = /[A-Za-z]/
const HAS_DIGIT = /\d/

export const PASSWORD_HINT = 'At least 8 characters, with a letter and a digit.'

function text(value) {
  return String(value ?? '').trim()
}

function emailError(email) {
  if (!text(email)) return 'Enter your email address.'
  return EMAIL.test(text(email)) ? null : 'Enter a valid email address, like name@example.com.'
}

/** Drops the fields that passed, so the result holds only real problems: { field: message }. */
function onlyErrors(checks) {
  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message))
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}

export function validateSignIn({ email, password }) {
  return onlyErrors({
    email: emailError(email),
    password: password ? null : 'Enter your password.',
  })
}

export function validateRegistration({ name, email, password }) {
  const passwordOk =
    String(password ?? '').length >= 8 && HAS_LETTER.test(password) && HAS_DIGIT.test(password)
  return onlyErrors({
    name: text(name).length >= 2 ? null : 'Enter your name.',
    email: emailError(email),
    password: passwordOk ? null : 'Use at least 8 characters, with a letter and a digit.',
  })
}

/** Checks a delivery address against the API contract: 10-digit phone, 6-digit pincode. */
export function validateAddress({ fullName, phone, line1, city, state, pincode }) {
  return onlyErrors({
    fullName:
      text(fullName).length >= 2 ? null : 'Enter the full name of the person receiving the order.',
    phone: PHONE.test(text(phone)) ? null : 'Enter a 10-digit phone number, digits only.',
    line1: text(line1) ? null : 'Enter the house number and street.',
    city: text(city) ? null : 'Enter the city.',
    state: text(state) ? null : 'Choose the state.',
    pincode: PINCODE.test(text(pincode)) ? null : 'Enter the 6-digit pincode.',
  })
}

/** Trims an address down to the fields of the contract; an empty second line is left out. */
export function cleanAddress({ fullName, phone, line1, line2, city, state, pincode }) {
  const address = {
    fullName: text(fullName),
    phone: text(phone),
    line1: text(line1),
    city: text(city),
    state: text(state),
    pincode: text(pincode),
  }
  return text(line2) ? { ...address, line2: text(line2) } : address
}
