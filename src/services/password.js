import { ApiError } from './ApiError'

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Random bytes from the browser's cryptographic generator, as a hex string. */
export function randomHex(byteLength) {
  return toHex(crypto.getRandomValues(new Uint8Array(byteLength)))
}

/**
 * SHA-256 of "salt:password" as hex, computed with Web Crypto.
 *
 * This keeps the plain password out of localStorage, and nothing more. It is a demo, not real
 * security: SHA-256 is far too fast for password storage, and everything here runs in a browser
 * the visitor fully controls. A real shop hashes with a slow algorithm on a server.
 */
export async function hashPassword(password, salt) {
  if (!globalThis.crypto?.subtle) {
    throw new ApiError(
      'INTERNAL',
      'Demo accounts need Web Crypto, which browsers only offer on HTTPS pages and on localhost.',
    )
  }
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return toHex(new Uint8Array(digest))
}
