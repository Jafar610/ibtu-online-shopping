import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Truck,
  Phone,
  Calendar,
  Package,
  Check,
  Copy,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Loader2,
} from 'lucide-react'
import CustomerLayout from '../../components/customer/CustomerLayout'
import TrackingTimeline from '../../components/customer/TrackingTimeline'
import OrderStatusBadge from '../../components/customer/OrderStatusBadge'
import checkoutApi from '../../services/api/checkoutApi'

export default function OrderTrackingPage() {
  const { orderId } = useParams()
  const [copied, setCopied] = useState(false)
  const [tracking, setTracking] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setError(null)

    checkoutApi
      .getOrderTracking(orderId)
      .then((data) => {
        if (isMounted) {
          setTracking(data)
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'No tracking information found for this order.')
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [orderId])

  if (isLoading) {
    return (
      <CustomerLayout
        activeNav="orders"
        title="Track Shipment"
        subtitle="Loading shipment tracking..."
        breadcrumbs={[
          { label: 'My Orders', to: '/account/orders' },
          { label: 'Tracking' },
        ]}
      >
        <div className="p-20 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#103321] mx-auto" />
          <p className="text-xs font-bold text-gray-500">Checking courier dispatch status...</p>
        </div>
      </CustomerLayout>
    )
  }

  if (error || !tracking) {
    return (
      <CustomerLayout
        activeNav="orders"
        title="Track Shipment"
        subtitle="Follow the step-by-step dispatch and courier journey of your order."
        breadcrumbs={[
          { label: 'My Orders', to: '/account/orders' },
          { label: 'Tracking Not Found' },
        ]}
      >
        <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="font-serif font-bold text-lg text-[#103321]">
              Shipment Tracking Unavailable
            </h3>
            <p className="text-xs text-gray-500">
              {error || `We could not find shipment details for order "${orderId}". The order is being prepared and will be assigned a courier shortly.`}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to={`/account/orders/${orderId}`}
              className="px-5 py-2.5 rounded-xl bg-[#103321] hover:bg-[#95C623] hover:text-[#103321] text-white text-xs font-bold transition-all inline-flex items-center gap-2 shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Order Details</span>
            </Link>
            <Link
              to="/account/orders"
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors"
            >
              All Orders
            </Link>
          </div>
        </div>
      </CustomerLayout>
    )
  }

  const trackingNumber = tracking.tracking_number || 'ET-PENDING'
  const shipmentStatus = tracking.shipment_status || 'pending'
  const normalizedStatus = shipmentStatus.toLowerCase().trim().replace(/\s+/g, '_')

  // Build progression stages matching all backend shipment statuses
  const stageDefs = [
    { key: 'pending', label: 'Order Confirmed & Packaging', description: 'Shipment record created and order queued for preparation.' },
    { key: 'processing', label: 'Artisan Quality Check', description: 'Garments inspected and carefully packaged for dispatch.' },
    { key: 'shipped', label: 'Dispatched with Courier', description: 'Handed over to the courier partner.' },
    { key: 'in_transit', label: 'In Transit', description: 'On the way to your destination city.' },
    { key: 'out_for_delivery', label: 'Out for Delivery', description: 'Courier is on the way to your delivery address.' },
    { key: 'delivered', label: 'Package Delivered', description: 'Delivered to recipient.' },
  ]

  const statusStepMap = {
    pending: 0,
    processing: 1,
    shipped: 2,
    in_transit: 3,
    out_for_delivery: 4,
    delivered: 5,
    failed: 3,
    returned: 3,
  }
  const currentIndex = statusStepMap[normalizedStatus] ?? 0

  const formatStageDate = (dateStr) => {
    if (!dateStr) return null
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return null
    }
  }

  const computedStages = stageDefs.map((def, idx) => {
    const isDelivered = normalizedStatus === 'delivered'
    const isCompleted = idx < currentIndex || (idx === currentIndex && isDelivered)
    const isCurrent = idx === currentIndex && !isDelivered

    let stageTime = isCompleted ? 'Completed' : isCurrent ? 'In progress' : 'Upcoming'
    if (def.key === 'shipped' && tracking.shipped_at && isCompleted) {
      stageTime = formatStageDate(tracking.shipped_at) || 'Completed'
    } else if (def.key === 'delivered' && tracking.delivered_at && isCompleted) {
      stageTime = formatStageDate(tracking.delivered_at) || 'Delivered'
    }

    return {
      key: def.key,
      label: def.label,
      description:
        isCurrent && tracking.delivery_notes
          ? tracking.delivery_notes
          : def.description,
      completed: isCompleted,
      current: isCurrent,
      time: stageTime,
    }
  })

  const shipmentObj = {
    trackingNumber,
    courierName: tracking.courier_name || 'Ethio Post Express',
    courierPhone: tracking.courier_phone || '+251 11 551 0422',
    shipmentStatus: tracking.shipment_status,
    estimatedDelivery: tracking.estimated_delivery_date,
    stages: computedStages,
  }

  const handleCopyTracking = () => {
    if (trackingNumber) {
      navigator.clipboard?.writeText(trackingNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <CustomerLayout
      activeNav="orders"
      title={`Live Tracking: ${tracking.order_number || orderId}`}
      subtitle="Follow the real-time fulfillment and courier dispatch across Ethiopia."
      breadcrumbs={[
        { label: 'My Orders', to: '/account/orders' },
        { label: tracking.order_number || orderId, to: `/account/orders/${orderId}` },
        { label: 'Tracking' },
      ]}
      action={
        <Link
          to={`/account/orders/${orderId}`}
          className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>View Order Details</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Courier Summary Banner */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#103321] text-[#95C623] flex items-center justify-center shrink-0">
              <Truck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-serif font-extrabold text-lg text-[#103321]">
                  {shipmentObj.courierName}
                </h3>
                <OrderStatusBadge status={shipmentStatus} type="order" />
              </div>
              <p className="text-xs text-gray-500">
                Official Ethiopian Logistics & Express Doorstep Delivery
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs text-gray-600 flex-wrap">
                <span className="flex items-center gap-1 font-mono bg-gray-100 px-2 py-0.5 rounded text-[11px]">
                  Tracking: <strong>{trackingNumber}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyTracking}
                  className="text-xs font-bold text-[#103321] hover:text-[#95C623] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="md:text-right border-t md:border-t-0 pt-4 md:pt-0 border-gray-100 space-y-1">
            <span className="text-xs text-gray-400 block font-medium">Estimated Doorstep Arrival</span>
            <span className="font-serif text-lg font-bold text-[#103321] block">
              {shipmentObj.estimatedDelivery
                ? new Date(shipmentObj.estimatedDelivery).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Within 2-3 business days'}
            </span>
            <span className="text-[11px] text-gray-500">Delivering to your registered address</span>
          </div>
        </div>

        {/* Timeline Component */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="font-serif font-bold text-base text-[#103321]">
              Delivery Journey
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Updates recorded by courier checkpoints and dispatch agents.
            </p>
          </div>

          <TrackingTimeline shipment={shipmentObj} orderStatus={tracking.order_status} />
        </div>
      </div>
    </CustomerLayout>
  )
}
