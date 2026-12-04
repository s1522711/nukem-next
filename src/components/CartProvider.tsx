'use client'

import React, { createContext, useContext, useState, useSyncExternalStore } from 'react'

export type CartItem = {
  itemCode: string
  itemName: string
  price: number
  imageLocation: string | null
  quantity: number
}

type CartContextType = {
  items: CartItem[]
  addToCart: (item: CartItem) => void
  removeFromCart: (itemCode: string) => void
  updateQuantity: (itemCode: string, quantity: number) => void
  clearCart: () => void
  totalItems: number
  totalPrice: number
  subtotal: number
  shippingFee: number
  isCartOpen: boolean
  setIsCartOpen: (open: boolean) => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

// The cart lives in localStorage and is read through useSyncExternalStore,
// so it renders empty on the server and stays in sync across browser tabs.
const CART_KEY = 'nukem-cart'
// Must match MAX_QUANTITY in the checkout server action.
export const MAX_QUANTITY = 99
const EMPTY_CART: CartItem[] = []
let cartCache: { raw: string | null; items: CartItem[] } = { raw: null, items: EMPTY_CART }
const cartListeners = new Set<() => void>()

function readCart(): CartItem[] {
  const raw = localStorage.getItem(CART_KEY)
  if (raw !== cartCache.raw) {
    let items = EMPTY_CART
    if (raw) {
      try {
        items = JSON.parse(raw)
      } catch (e) {
        console.error('Failed to parse cart', e)
      }
    }
    cartCache = { raw, items }
  }
  return cartCache.items
}

function setCart(update: (prev: CartItem[]) => CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(update(readCart())))
  cartListeners.forEach((listener) => listener())
}

function subscribeCart(listener: () => void) {
  cartListeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    cartListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribeCart, readCart, () => EMPTY_CART)
  const [isCartOpen, setIsCartOpen] = useState(false)

  const addToCart = React.useCallback((newItem: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.itemCode === newItem.itemCode)
      if (existing) {
        return prev.map((i) =>
          i.itemCode === newItem.itemCode
            ? { ...i, quantity: Math.min(i.quantity + newItem.quantity, MAX_QUANTITY) }
            : i
        )
      }
      return [...prev, newItem]
    })
    setIsCartOpen(true)
  }, [])

  const removeFromCart = React.useCallback((itemCode: string) => {
    setCart((prev) => prev.filter((i) => i.itemCode !== itemCode))
  }, [])

  const updateQuantity = React.useCallback((itemCode: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(itemCode)
      return
    }
    setCart((prev) =>
      prev.map((i) => (i.itemCode === itemCode ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i))
    )
  }, [removeFromCart])

  const clearCart = React.useCallback(() => {
    setCart(() => EMPTY_CART)
  }, [])

  const totalItems = items.reduce((acc, i) => acc + i.quantity, 0)
  const subtotal = items.reduce((acc, i) => acc + i.price * i.quantity, 0)
  const shippingFee = items.length > 0 ? 100 : 0
  const totalPrice = subtotal + shippingFee

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        subtotal,
        shippingFee,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
