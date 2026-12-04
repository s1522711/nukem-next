'use client'

import React from 'react'
import { useCart, CartItem } from './CartProvider'

export function AddToCartButton({ item }: { item: CartItem }) {
  const { addToCart } = useCart()
  const handleAdd = () => addToCart(item)

  return (
    <button 
      onClick={handleAdd}
      className="relative flex items-center justify-center w-full h-16 text-xl font-bold tracking-[0.3em] uppercase text-obsidian bg-cyan-glow hover:bg-white transition-colors duration-300 tactical-border box-shadow-cyan disabled:opacity-50 overflow-hidden"
    >
      ADD TO MANIFEST
    </button>
  )
}
