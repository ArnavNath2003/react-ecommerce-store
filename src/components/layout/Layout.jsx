import { useEffect, useEffectEvent, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { useCartSync } from '../../hooks/useCartSync'
import CartPanel from '../cart/CartPanel'
import Footer from './Footer'
import Header from './Header'
import MainNav from './MainNav'
import TopBar from './TopBar'

/**
 * The frame around every page. It also handles what a browser would do on a real page load
 * and a single-page app has to do itself: on a move to another page it scrolls to the top
 * (except for back and forward, where the browser restores the position) and moves keyboard
 * focus to the main content.
 */
export default function Layout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const mainRef = useRef(null)
  const shownPath = useRef(pathname)

  useCartSync()

  const showNewPage = useEffectEvent(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
    mainRef.current.focus({ preventScroll: true })
  })

  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    showNewPage()
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2.5 focus:font-semibold focus:shadow-card"
      >
        Skip to main content
      </a>
      <TopBar />
      <Header />
      <MainNav />
      <main ref={mainRef} id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <CartPanel />
    </div>
  )
}
