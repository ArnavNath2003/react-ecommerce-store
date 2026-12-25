import { ApiContext } from './ApiContext'
import AuthProvider from './AuthProvider'
import CartProvider from './CartProvider'
import ToastProvider from './ToastProvider'
import WishlistProvider from './WishlistProvider'

/**
 * Every provider the screens need, in dependency order. It must sit inside a router, because
 * toasts can contain links.
 */
export default function AppProviders({ api, storage, children }) {
  return (
    <ApiContext value={api}>
      <ToastProvider>
        <AuthProvider>
          <CartProvider storage={storage}>
            <WishlistProvider storage={storage}>{children}</WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ApiContext>
  )
}
