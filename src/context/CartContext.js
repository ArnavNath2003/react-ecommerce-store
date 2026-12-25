import { createContext, useContext } from 'react'

export const CartContext = createContext(null)

/** The cart: its lines, coupon and totals, plus the functions that change it. */
export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart must be used inside <AppProviders>.')
  return cart
}
