import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import checkoutApi from '../services/api/checkoutApi'
import { addressApi } from '../services/api/addressApi'
import { useAuth } from './AuthContext'
import { useCart } from './CartContext'

const CheckoutContext = createContext()

const STORAGE_KEY_SHIPPING = 'ibtu_checkout_shipping'
const STORAGE_KEY_PAYMENT = 'ibtu_checkout_payment'
const STORAGE_KEY_COUPON = 'ibtu_checkout_coupon'

export function CheckoutProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const { cartItems } = useCart()

  // 1. Shipping Address State
  const [shippingAddress, setShippingAddressState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SHIPPING)
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return null
  })

  // 2. Payment Method State: 'telebirr' | 'cbe_birr' | 'bank_transfer' | 'cash_on_delivery'
  const [paymentMethod, setPaymentMethodState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PAYMENT)
      if (saved) {
        return saved === 'cod' ? 'cash_on_delivery' : saved
      }
    } catch {
      // ignore
    }
    return 'telebirr'
  })

  // 3. Coupon State
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COUPON)
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return null
  })

  // 4. Receipt Upload State (for Telebirr / CBE Birr / Bank Transfer proof)
  // { name, size, previewUrl, rawFile }
  const [receiptFile, setReceiptFile] = useState(null)

  // 5. Temporary Latest Placed Order
  const [latestOrder, setLatestOrder] = useState(() => {
    try {
      const saved = sessionStorage.getItem('ibtu_latest_order')
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return null
  })

  // 6. Backend Checkout Preview State
  const [preview, setPreview] = useState(null)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(null)

  // 7. Payment Instructions Config State
  const [paymentInstructions, setPaymentInstructions] = useState({})

  // Load backend payment instructions on mount
  useEffect(() => {
    let isMounted = true
    checkoutApi
      .getPaymentInstructions()
      .then((instructions) => {
        if (isMounted && instructions) {
          setPaymentInstructions(instructions)
        }
      })
      .catch((err) => {
        console.warn('Failed to load payment instructions:', err.message)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Auto-fetch default address if authenticated and no address currently selected
  useEffect(() => {
    if (!isAuthenticated || shippingAddress) return

    let isMounted = true
    addressApi
      .getAddresses()
      .then((addresses) => {
        if (!isMounted || !Array.isArray(addresses) || addresses.length === 0) return
        const defaultAddr = addresses.find((a) => a.isDefault || a.is_default) || addresses[0]
        if (defaultAddr) {
          setShippingAddressState(defaultAddr)
          try {
            localStorage.setItem(STORAGE_KEY_SHIPPING, JSON.stringify(defaultAddr))
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        console.warn('Could not auto-load saved addresses for checkout:', err.message)
      })

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, shippingAddress])

  // Persist shipping address
  const setShippingAddress = useCallback((addr) => {
    setShippingAddressState(addr)
    try {
      if (addr) {
        localStorage.setItem(STORAGE_KEY_SHIPPING, JSON.stringify(addr))
      } else {
        localStorage.removeItem(STORAGE_KEY_SHIPPING)
      }
    } catch {
      // ignore
    }
  }, [])

  // Persist payment method
  const setPaymentMethod = useCallback((method) => {
    const normalized = method === 'cod' ? 'cash_on_delivery' : method
    setPaymentMethodState(normalized)
    try {
      localStorage.setItem(STORAGE_KEY_PAYMENT, normalized)
    } catch {
      // ignore
    }
  }, [])

  // 8. Fetch Checkout Preview from Backend
  const refreshPreview = useCallback(async () => {
    if (!isAuthenticated || cartItems.length === 0) {
      setPreview(null)
      setIsPreviewLoading(false)
      return null
    }

    setIsPreviewLoading(true)
    setPreviewError(null)

    try {
      const data = await checkoutApi.previewCheckout({
        shippingAddressId: shippingAddress?.id || null,
        couponCode: appliedCoupon?.code || null,
      })
      setPreview(data)
      return data
    } catch (err) {
      const msg = err.message || 'Failed to calculate checkout preview.'
      setPreviewError(msg)
      // If coupon was invalid, clear applied coupon
      if (appliedCoupon && err.status === 400 && msg.toLowerCase().includes('coupon')) {
        setAppliedCoupon(null)
        try {
          localStorage.removeItem(STORAGE_KEY_COUPON)
        } catch {
          // ignore
        }
      }
      return null
    } finally {
      setIsPreviewLoading(false)
    }
  }, [isAuthenticated, cartItems.length, shippingAddress?.id, appliedCoupon?.code])

  // Re-run preview whenever cart items, selected address, or coupon changes
  useEffect(() => {
    refreshPreview()
  }, [refreshPreview])

  // Coupon handlers connected to backend validation
  const applyCoupon = async (rawCode) => {
    if (!rawCode || !rawCode.trim()) {
      return { success: false, message: 'Please enter a coupon code.' }
    }
    const cleanCode = rawCode.trim().toUpperCase()

    try {
      const val = await checkoutApi.validateCoupon(cleanCode)
      const couponObj = {
        code: val.coupon_code || cleanCode,
        discountType: val.discount_type,
        discountValue: val.discount_value,
        discountAmount: val.discount_amount,
        description:
          val.discount_type === 'percentage'
            ? `${val.discount_value}% Discount`
            : `${val.discount_value} ETB Discount`,
      }

      setAppliedCoupon(couponObj)
      try {
        localStorage.setItem(STORAGE_KEY_COUPON, JSON.stringify(couponObj))
      } catch {
        // ignore
      }

      // Refresh preview to apply new discount
      await refreshPreview()

      return {
        success: true,
        message: `Coupon "${couponObj.code}" applied successfully! (${couponObj.description})`,
      }
    } catch (err) {
      return {
        success: false,
        message: err.message || `Coupon "${cleanCode}" could not be applied.`,
      }
    }
  }

  const removeCoupon = async () => {
    setAppliedCoupon(null)
    try {
      localStorage.removeItem(STORAGE_KEY_COUPON)
    } catch {
      // ignore
    }
    // Refresh preview with no coupon
    if (isAuthenticated && cartItems.length > 0) {
      try {
        await checkoutApi.previewCheckout({
          shippingAddressId: shippingAddress?.id || null,
          couponCode: null,
        }).then(setPreview)
      } catch {
        // ignore
      }
    }
  }

  // Calculate pricing breakdown using backend-calculated preview as authoritative
  const calculateTotals = useCallback(
    (fallbackSubtotal = 0) => {
      if (preview) {
        return {
          subtotal: preview.subtotal,
          shippingFee: preview.shippingFee,
          discountAmount: preview.discountAmount,
          totalAmount: preview.totalAmount,
          isFreeShipping: preview.shippingFee === 0,
          currency: preview.currency || 'ETB',
          canCheckout: preview.canCheckout,
          items: preview.items,
        }
      }

      // Fallback calculation while preview is loading
      const freeShippingThreshold = 2000
      const shippingFee = fallbackSubtotal >= freeShippingThreshold || fallbackSubtotal === 0 ? 0 : 150
      const discountAmount = appliedCoupon ? appliedCoupon.discountAmount || 0 : 0
      const totalAmount = Math.max(0, fallbackSubtotal - discountAmount + shippingFee)

      return {
        subtotal: fallbackSubtotal,
        shippingFee,
        discountAmount,
        totalAmount,
        isFreeShipping: shippingFee === 0,
        currency: 'ETB',
        canCheckout: true,
        items: [],
      }
    },
    [preview, appliedCoupon]
  )

  // Real backend order creation
  const createOrder = async ({ customerNotes = null } = {}) => {
    if (!shippingAddress || !shippingAddress.id) {
      throw new Error('Please select a saved delivery address before placing your order.')
    }

    const normalizedMethod = paymentMethod === 'cod' ? 'cash_on_delivery' : paymentMethod

    // 1. Submit order to backend
    const result = await checkoutApi.createOrder({
      shippingAddressId: shippingAddress.id,
      paymentMethod: normalizedMethod,
      couponCode: appliedCoupon?.code || null,
      customerNotes,
    })

    const { order, payment } = result

    // 2. If customer attached a receipt file and method is not COD, upload it now
    if (receiptFile?.rawFile && payment?.id && normalizedMethod !== 'cash_on_delivery') {
      try {
        await checkoutApi.uploadPaymentReceipt(payment.id, receiptFile.rawFile)
        if (payment) {
          payment.verification_status = 'awaiting_review'
        }
      } catch (uploadErr) {
        console.warn('Receipt upload deferred or failed:', uploadErr.message)
      }
    }

    // 3. Persist latest order state
    setLatestOrder(order)
    try {
      sessionStorage.setItem('ibtu_latest_order', JSON.stringify(order))
    } catch {
      // ignore
    }

    return { order, payment }
  }

  const resetCheckout = () => {
    setReceiptFile(null)
    setAppliedCoupon(null)
    setPreview(null)
    try {
      localStorage.removeItem(STORAGE_KEY_COUPON)
    } catch {
      // ignore
    }
  }

  return (
    <CheckoutContext.Provider
      value={{
        shippingAddress,
        setShippingAddress,
        paymentMethod,
        setPaymentMethod,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        receiptFile,
        setReceiptFile,
        calculateTotals,
        createOrder,
        latestOrder,
        resetCheckout,
        preview,
        isPreviewLoading,
        previewError,
        refreshPreview,
        paymentInstructions,
      }}
    >
      {children}
    </CheckoutContext.Provider>
  )
}

export function useCheckout() {
  const context = useContext(CheckoutContext)
  if (!context) {
    throw new Error('useCheckout must be used within a CheckoutProvider')
  }
  return context
}
export default CheckoutContext
