'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_INVENTORY_KEY, getProductPrice, type Product } from '@/lib/products'

export type CartItem = Product & { quantity: number; selectedSize?: string; selectedColor?: string }

export function getCartItemKey(item: Pick<CartItem, 'id' | 'name' | 'selectedSize' | 'selectedColor'>) {
  return `${item.id ?? item.name}::${item.selectedSize || ''}::${item.selectedColor || ''}`
}

type CartContextValue = {
  items: CartItem[]
  itemCount: number
  subtotal: number
  addItem: (product: Product, selectedSize?: string, quantity?: number, selectedColor?: string) => void
  updateQuantity: (itemKey: string, quantity: number) => void
  removeItem: (itemKey: string) => void
  clearCart: () => void
  catalogSyncError: string
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)
const storageKey = 'whispering-willow-cart'

export function reconcileCartItems(items: CartItem[], products: Product[]): CartItem[] {
  return items.flatMap((item) => {
    const product = item.id == null
      ? products.find((candidate) => candidate.name === item.name)
      : products.find((candidate) => candidate.id === item.id)

    if (!product || product.isActive === false || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      return []
    }

    if (product.sizes?.length) {
      if (!item.selectedSize || !product.sizes.includes(item.selectedSize)) return []
      if (product.inventory && (product.inventory[item.selectedSize] ?? 0) <= 0) return []
    } else {
      if (item.selectedSize) return []
      if (product.inventory && (product.inventory[DEFAULT_INVENTORY_KEY] ?? 0) <= 0) return []
    }

    if (product.colors?.length) {
      if (!item.selectedColor || !product.colors.includes(item.selectedColor)) return []
    } else if (item.selectedColor) {
      return []
    }

    return [{ ...product, selectedSize: item.selectedSize, selectedColor: item.selectedColor, quantity: item.quantity }]
  })
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [hasLoaded, setHasLoaded] = useState(false)
  const [catalogSyncError, setCatalogSyncError] = useState('')
  const isSyncing = useRef(false)

  useEffect(() => {
    const stored = window.localStorage.getItem(storageKey)
    if (stored) {
      try {
        setItems(JSON.parse(stored) as CartItem[])
      } catch {
        window.localStorage.removeItem(storageKey)
      }
    }
    setHasLoaded(true)
  }, [])

  const refreshCart = useCallback(async () => {
    if (isSyncing.current || document.visibilityState === 'hidden') return
    isSyncing.current = true
    try {
      const response = await fetch('/api/products', { cache: 'no-store' })
      const result = await response.json() as Product[] | { error?: string }
      if (!response.ok || !Array.isArray(result)) {
        const errorMessage = result && !Array.isArray(result) ? result.error : undefined
        throw new Error(errorMessage || 'Unable to verify cart availability.')
      }
      setItems((current) => reconcileCartItems(current, result))
      setCatalogSyncError('')
    } catch (error) {
      setCatalogSyncError(error instanceof Error ? error.message : 'Unable to verify cart availability.')
    } finally {
      isSyncing.current = false
    }
  }, [])

  useEffect(() => {
    if (!hasLoaded) return

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refreshCart()
    }
    void refreshCart()
    const interval = window.setInterval(() => void refreshCart(), 60_000)
    window.addEventListener('focus', refreshCart)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshCart)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [hasLoaded, refreshCart])

  useEffect(() => {
    if (!hasLoaded) return
    window.localStorage.setItem(storageKey, JSON.stringify(items))
  }, [hasLoaded, items])

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + getProductPrice(item) * item.quantity, 0),
    addItem: (product, selectedSize, quantity = 1, selectedColor) => setItems((current) => {
      const itemKey = getCartItemKey({ ...product, selectedSize, selectedColor })
      const existing = current.find((item) => getCartItemKey(item) === itemKey)
      if (existing) {
        return current.map((item) => getCartItemKey(item) === itemKey ? { ...item, quantity: item.quantity + quantity } : item)
      }
      return [...current, { ...product, selectedSize, selectedColor, quantity }]
    }),
    updateQuantity: (itemKey, quantity) => setItems((current) => quantity > 0
      ? current.map((item) => getCartItemKey(item) === itemKey ? { ...item, quantity } : item)
      : current.filter((item) => getCartItemKey(item) !== itemKey)),
    removeItem: (itemKey) => setItems((current) => current.filter((item) => getCartItemKey(item) !== itemKey)),
    clearCart: () => setItems([]),
    catalogSyncError,
    refreshCart,
  }), [catalogSyncError, items, refreshCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}