import { ShoppingBag, ShieldCheck, Loader2, AlertCircle } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useCheckout } from '../../context/CheckoutContext'
import CouponInput from './CouponInput'

export default function CheckoutOrderSummary({ showItemsList = true }) {
  const { cartItems, subtotal } = useCart()
  const {
    calculateTotals,
    appliedCoupon,
    preview,
    isPreviewLoading,
    previewError,
  } = useCheckout()

  const { shippingFee, discountAmount, totalAmount, isFreeShipping, currency } = calculateTotals(subtotal)

  // Use preview items with live prices and stock status if available, else cartItems
  const itemsToDisplay = preview?.items?.length > 0 ? preview.items : cartItems

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-6">
      {/* Heading */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <h3 className="font-serif font-bold text-base text-[#103321] flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#95C623]" />
          <span>Order Summary</span>
          {isPreviewLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
        </h3>
        <span className="text-xs text-gray-400">
          {itemsToDisplay.reduce((sum, item) => sum + (item.quantity || 1), 0)} items
        </span>
      </div>

      {/* Preview Error Notice */}
      {previewError && (
        <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700 flex items-start gap-2 animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{previewError}</span>
        </div>
      )}

      {/* Cart Items List */}
      {showItemsList && (
        <div className="max-h-60 overflow-y-auto divide-y divide-gray-100 pr-1 scrollbar-thin">
          {itemsToDisplay.map((item, idx) => {
            const itemKey = item.key || item.id || `preview-${item.variantId || idx}`
            const unitPrice = item.unitPrice || item.price || 0
            const lineTotal = item.lineTotal || item.totalPrice || unitPrice * item.quantity

            return (
              <div key={itemKey} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                <div className="w-14 h-16 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0 relative">
                  <img
                    src={item.image || item.imageUrl}
                    alt={item.name || item.productName}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 bg-[#103321] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-md shadow-xs">
                    {item.quantity}x
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="font-serif font-bold text-xs text-[#103321] truncate">
                    {item.name || item.productName}
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Size: {item.size} • Color: {item.color}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {unitPrice.toLocaleString()} {currency || 'ETB'} each
                  </p>
                  {item.inStock === false && (
                    <span className="inline-block text-[10px] text-red-600 font-bold bg-red-50 px-1.5 py-0.5 rounded mt-0.5">
                      Out of stock
                    </span>
                  )}
                </div>

                <span className="font-serif font-bold text-xs text-[#103321] shrink-0">
                  {lineTotal.toLocaleString()} {currency || 'ETB'}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Coupon input */}
      <CouponInput />

      {/* Cost Breakdown */}
      <div className="space-y-2.5 text-xs text-gray-600 pt-3 border-t border-gray-100">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-medium text-gray-900">
            {subtotal.toLocaleString()} {currency || 'ETB'}
          </span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-700 font-semibold">
            <span>Discount ({appliedCoupon?.code})</span>
            <span>-{discountAmount.toLocaleString()} {currency || 'ETB'}</span>
          </div>
        )}

        <div className="flex justify-between">
          <span className="flex items-center gap-1.5">
            <span>Delivery Fee</span>
            {isFreeShipping && (
              <span className="text-[10px] bg-[#95C623]/20 text-[#103321] font-bold px-1.5 py-0.2 rounded">
                Free Nationwide
              </span>
            )}
          </span>
          <span className="font-medium text-gray-900">
            {isFreeShipping ? 'Free' : `${shippingFee.toLocaleString()} ${currency || 'ETB'}`}
          </span>
        </div>

        <div className="flex justify-between text-gray-400">
          <span>Estimated VAT (15%)</span>
          <span>Included</span>
        </div>

        {/* Total */}
        <div className="pt-3 border-t border-gray-100 flex justify-between items-baseline">
          <div>
            <span className="text-sm font-bold text-[#103321] block">Total Amount</span>
            <span className="text-[10px] text-gray-400">Ethiopian Birr ({currency || 'ETB'})</span>
          </div>
          <span className="font-serif text-2xl font-extrabold text-[#103321]">
            {totalAmount.toLocaleString()} {currency || 'ETB'}
          </span>
        </div>
      </div>

      {/* Assurance banner */}
      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 text-[11px] text-gray-500 space-y-1.5">
        <div className="flex items-center gap-1.5 text-gray-700 font-bold">
          <ShieldCheck className="w-4 h-4 text-[#95C623]" />
          <span>Authentic Handwoven Guarantee</span>
        </div>
        <p className="leading-relaxed">
          Every cultural attire item is individually crafted by certified Ethiopian artisans in Addis Ababa and surrounding regions.
        </p>
      </div>
    </div>
  )
}
