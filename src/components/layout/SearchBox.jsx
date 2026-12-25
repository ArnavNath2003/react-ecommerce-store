import { useEffect, useEffectEvent, useId, useRef } from 'react'
import { useLocation, useMatch, useNavigate, useSearchParams } from 'react-router'
import { useDebouncedCallback } from '../../hooks/useDebouncedCallback'
import { buildShopParams, parseShopParams, shopPath } from '../../lib/shopParams'
import Icon from '../ui/Icon'

const SEARCH_DEBOUNCE_MS = 300

/**
 * The header's search box. The search term lives in the shop's URL (?search=...).
 * On the shop page the URL follows the typing, debounced so that a burst of keystrokes causes
 * one update; on other pages, submitting the form opens the shop with the term.
 *
 * The input is uncontrolled on purpose. The box writes to the URL after a delay, so if the URL
 * also drove the input's value, a slow echo could overwrite newer keystrokes. Instead the box
 * remembers the last term it wrote and only copies the URL into the input when the URL changed
 * for another reason (back button, "Clear filters").
 *
 * A move to another page drops a term that is still waiting to be written. Otherwise a visitor
 * who types and then quickly opens a product would be pulled back to the shop a moment later.
 */
export default function SearchBox() {
  const inputId = useId()
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const onShopPage = useMatch('/shop') !== null
  const termInUrl = onShopPage ? parseShopParams(searchParams).search : ''
  const lastWritten = useRef(termInUrl)

  function writeTerm(term) {
    lastWritten.current = term
    if (onShopPage) {
      setSearchParams(
        (current) => buildShopParams({ ...parseShopParams(current), search: term, page: 1 }),
        { replace: true },
      )
    } else {
      navigate(shopPath({ search: term }))
    }
  }

  const [writeTermSoon, cancelPendingWrite] = useDebouncedCallback(writeTerm, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    if (termInUrl !== lastWritten.current) {
      lastWritten.current = termInUrl
      cancelPendingWrite()
      inputRef.current.value = termInUrl
    }
  }, [termInUrl, cancelPendingWrite])

  // The box only writes to the query string, so a new path always means the visitor went elsewhere.
  const showTermOfNewPage = useEffectEvent(() => {
    cancelPendingWrite()
    lastWritten.current = termInUrl
    inputRef.current.value = termInUrl
  })
  const shownPath = useRef(pathname)
  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    showTermOfNewPage()
  }, [pathname])

  function handleChange(event) {
    if (onShopPage) writeTermSoon(event.target.value.trim())
  }

  function handleSubmit(event) {
    event.preventDefault()
    cancelPendingWrite()
    writeTerm(inputRef.current.value.trim())
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative">
      <label htmlFor={inputId} className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        name="search"
        defaultValue={termInUrl}
        onChange={handleChange}
        placeholder="Search plants, lamps, notebooks"
        autoComplete="off"
        enterKeyHint="search"
        className="block h-11 w-full rounded-pill border border-muted bg-white pr-12 pl-4 text-base text-ink placeholder:text-muted"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-pill text-primary hover:text-primary-dark"
      >
        <Icon name="search" />
      </button>
    </form>
  )
}
