const AUTH_PAGES = ['/signin', '/register']

/**
 * The page to return to after signing in, read from the "next" query parameter. Only paths
 * inside this app are accepted; anything else (a full URL, "//host") falls back to home.
 */
export function safeNextPath(value) {
  const isLocalPath = typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
  return isLocalPath ? value : '/'
}

/** A link to an auth page that remembers where to come back to. */
export function authPath(page, next) {
  const isWorthRemembering =
    next && next !== '/' && !AUTH_PAGES.some((path) => next.startsWith(path))
  return isWorthRemembering ? `${page}?next=${encodeURIComponent(next)}` : page
}
