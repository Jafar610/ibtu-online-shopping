/**
 * IBTU E-Commerce Frontend
 * src/context/WishlistContext.jsx
 *
 * Real Backend-Integrated Wishlist Context:
 *  - Communicates directly with Node.js/Express wishlist API (wishlistApi.js)
 *  - Dedicated to authenticated customer sessions
 *  - Automatically loads on login/registration and clears on logout
 *  - Single source of truth across Navbar count, Product Cards, Product Details, and Wishlist Page
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react'
import wishlistApi from '../services/api/wishlistApi'
import { useAuth } from './AuthContext'

const WishlistContext = createContext()

export function WishlistProvider({ children }) {
  const { user, isAuthenticated, isInitializing: isAuthInitializing } = useAuth()

  const [wishlist, setWishlist] = useState({
    id: null,
    name: 'My Wishlist',
    total_items: 0,
    items: [],
  })

  const [isLoading, setIsLoading] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState(null)
  const [notification, setNotification] = useState(null)

  const prevUserRef = useRef(null)
  const initialLoadRef = useRef(false)

  const showNotification = useCallback((message) => {
    setNotification(message)
    setTimeout(() => {
      setNotification((curr) => (curr === message ? null : curr))
    }, 2800)
  }, [])

  // Verify caller is an authenticated customer account
  const isCustomerAccount = useMemo(() => {
    if (!isAuthenticated || !user) return false
    const roles = (user.roles || (user.role ? [user.role] : [])).map((r) =>
      String(r).toLowerCase()
    )
    return roles.length === 0 || roles.includes('customer')
  }, [isAuthenticated, user])

  // 1. Sync Wishlist with Authentication State
  useEffect(() => {
    if (isAuthInitializing) return

    let isMounted = true

    async function loadCustomerWishlist() {
      setIsLoading(true)
      setError(null)

      try {
        const res = await wishlistApi.getWishlist()
        if (isMounted && res.data) {
          setWishlist(res.data)
        }
        // Safely clean up obsolete mock localStorage key after backend sync
        try {
          localStorage.removeItem('ibtu_wishlist')
        } catch {
          // ignore
        }
      } catch (err) {
        console.error('Failed to load wishlist:', err)
        if (isMounted) {
          setError(err.message || 'Failed to load wishlist.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
          initialLoadRef.current = true
        }
      }
    }

    const currentUserId = user ? user.id : null
    const userChanged = prevUserRef.current !== currentUserId

    if (userChanged || !initialLoadRef.current) {
      prevUserRef.current = currentUserId

      if (isAuthenticated && isCustomerAccount) {
        loadCustomerWishlist()
      } else {
        // Unauthenticated or non-customer: clear wishlist state
        setWishlist({
          id: null,
          name: 'My Wishlist',
          total_items: 0,
          items: [],
        })
        setIsLoading(false)
        initialLoadRef.current = true
      }
    }
  }, [isAuthInitializing, isAuthenticated, isCustomerAccount, user])

  // Set of saved product IDs and slugs for quick O(1) checks
  const savedProductIds = useMemo(() => {
    const ids = new Set()
    wishlist.items.forEach((it) => {
      if (it.id) ids.add(String(it.id))
      if (it.product_id) ids.add(String(it.product_id))
      if (it.slug) ids.add(String(it.slug).toLowerCase())
    })
    return ids
  }, [wishlist.items])

  const isInWishlist = useCallback(
    (productIdOrSlug) => {
      if (!productIdOrSlug) return false
      return (
        savedProductIds.has(String(productIdOrSlug)) ||
        savedProductIds.has(String(productIdOrSlug).toLowerCase())
      )
    },
    [savedProductIds]
  )

  // 2. Add to Wishlist
  const addToWishlist = useCallback(
    async (product) => {
      if (!product) return false
      if (!isAuthenticated || !isCustomerAccount) {
        showNotification('Please sign in as a customer to save items to your wishlist.')
        return false
      }

      const productId = Number(product.id || product.product_id)
      if (!productId || isNaN(productId)) {
        showNotification('Product information is invalid.')
        return false
      }

      setIsUpdating(true)
      setError(null)

      try {
        const res = await wishlistApi.addItem(productId)
        // Refresh wishlist to get full normalized item from database
        const refreshed = await wishlistApi.getWishlist()
        if (refreshed.data) {
          setWishlist(refreshed.data)
        }
        showNotification(res.message || `Saved "${product.name || 'Item'}" to your wishlist!`)
        return true
      } catch (err) {
        console.error('Failed to add product to wishlist:', err)
        const msg = err.message || 'Failed to save item to wishlist.'
        showNotification(msg)
        setError(msg)
        return false
      } finally {
        setIsUpdating(false)
      }
    },
    [isAuthenticated, isCustomerAccount, showNotification]
  )

  // 3. Remove from Wishlist
  const removeFromWishlist = useCallback(
    async (productIdOrSlug) => {
      if (!productIdOrSlug) return false
      if (!isAuthenticated || !isCustomerAccount) {
        return false
      }

      const target = wishlist.items.find(
        (it) =>
          String(it.id) === String(productIdOrSlug) ||
          String(it.product_id) === String(productIdOrSlug) ||
          String(it.slug).toLowerCase() === String(productIdOrSlug).toLowerCase()
      )

      const productId = target ? target.product_id || target.id : Number(productIdOrSlug)
      if (!productId || isNaN(productId)) return false

      setIsUpdating(true)
      setError(null)

      try {
        await wishlistApi.removeItem(productId)
        // Optimistically update state
        setWishlist((prev) => {
          const filtered = prev.items.filter(
            (it) =>
              it.id !== productId &&
              it.product_id !== productId &&
              String(it.slug).toLowerCase() !== String(productIdOrSlug).toLowerCase()
          )
          return {
            ...prev,
            total_items: filtered.length,
            items: filtered,
          }
        })
        showNotification(`Removed "${target?.name || 'Item'}" from your wishlist`)
        return true
      } catch (err) {
        console.error('Failed to remove product from wishlist:', err)
        const msg = err.message || 'Failed to remove item.'
        showNotification(msg)
        setError(msg)
        return false
      } finally {
        setIsUpdating(false)
      }
    },
    [isAuthenticated, isCustomerAccount, wishlist.items, showNotification]
  )

  // 4. Toggle Wishlist
  const toggleWishlist = useCallback(
    async (product) => {
      if (!product) return false
      if (!isAuthenticated) {
        showNotification('Please sign in to save items to your wishlist.')
        return false
      }

      const idOrSlug = product.id || product.product_id || product.slug
      if (isInWishlist(idOrSlug)) {
        return await removeFromWishlist(idOrSlug)
      } else {
        return await addToWishlist(product)
      }
    },
    [isAuthenticated, isInWishlist, removeFromWishlist, addToWishlist, showNotification]
  )

  // 5. Clear Wishlist
  const clearWishlist = useCallback(async () => {
    if (!isAuthenticated || !isCustomerAccount) return false
    setIsUpdating(true)
    setError(null)

    try {
      await wishlistApi.clearWishlist()
      setWishlist({
        id: null,
        name: 'My Wishlist',
        total_items: 0,
        items: [],
      })
      showNotification('Cleared all saved items from wishlist')
      return true
    } catch (err) {
      console.error('Failed to clear wishlist:', err)
      const msg = err.message || 'Failed to clear wishlist.'
      showNotification(msg)
      setError(msg)
      return false
    } finally {
      setIsUpdating(false)
    }
  }, [isAuthenticated, isCustomerAccount, showNotification])

  // 6. Refresh Wishlist
  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated || !isCustomerAccount) return
    setIsLoading(true)
    try {
      const res = await wishlistApi.getWishlist()
      if (res.data) {
        setWishlist(res.data)
      }
    } catch (err) {
      console.error('Failed to refresh wishlist:', err)
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, isCustomerAccount])

  const wishlistItems = wishlist.items
  const wishlistCount = wishlist.items.length

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistItems,
        wishlistCount,
        isLoading,
        isUpdating,
        error,
        notification,
        showNotification,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return context
}
