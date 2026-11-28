import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  Truck,
  RotateCcw,
  AlertCircle,
  XCircle,
  Loader2,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import OrderFilters from '../../components/admin/OrderFilters'
import OrderTable from '../../components/admin/OrderTable'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import adminOrderApi from '../../services/api/adminOrderApi'

// Backend-authoritative valid order status transitions
const VALID_ORDER_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrderStatus, setSelectedOrderStatus] = useState('all')
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  // Status Change State
  const [statusModalOrder, setStatusModalOrder] = useState(null)
  const [nextStatus, setNextStatus] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [statusError, setStatusError] = useState('')
  const [statusLoading, setStatusLoading] = useState(false)

  // Cancellation Modal State
  const [cancelModalOrder, setCancelModalOrder] = useState(null)
  const [cancelLoading, setCancelLoading] = useState(false)

  // Feedback Notification
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  // Map UI sort → backend params
  const getSortParams = (sort) => {
    if (sort === 'date-desc') return { sort_by: 'created_at', sort_order: 'desc' }
    if (sort === 'date-asc') return { sort_by: 'created_at', sort_order: 'asc' }
    if (sort === 'amount-desc') return { sort_by: 'total_amount', sort_order: 'desc' }
    if (sort === 'amount-asc') return { sort_by: 'total_amount', sort_order: 'asc' }
    return { sort_by: 'created_at', sort_order: 'desc' }
  }

  const fetchOrders = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const { sort_by, sort_order } = getSortParams(sortBy)
      const params = {
        page: currentPage,
        limit: pageSize,
        sort_by,
        sort_order,
      }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (selectedOrderStatus !== 'all') params.order_status = selectedOrderStatus
      if (selectedPaymentStatus !== 'all') params.payment_status = selectedPaymentStatus
      if (dateRange !== 'all') params.date_range = dateRange

      const data = await adminOrderApi.getOrders(params)
      setOrders(data.orders || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load orders. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedOrderStatus, selectedPaymentStatus, dateRange, sortBy])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedOrderStatus('all')
    setSelectedPaymentStatus('all')
    setDateRange('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  // Open Status Transition Modal
  const handleOpenStatusModal = (order) => {
    const allowed = VALID_ORDER_STATUS_TRANSITIONS[order.orderStatus] || []
    setStatusModalOrder(order)
    setNextStatus(allowed[0] || '')
    setStatusNote('')
    setStatusError('')
  }

  const handleCommitStatusChange = async () => {
    if (!statusModalOrder || !nextStatus) return
    setStatusLoading(true)
    setStatusError('')
    try {
      await adminOrderApi.updateOrderStatus(statusModalOrder.id, nextStatus, statusNote.trim())
      setStatusModalOrder(null)
      showFeedback(`Order ${statusModalOrder.orderNumber} status updated to ${nextStatus}.`)
      fetchOrders()
    } catch (err) {
      setStatusError(err.message || 'Status transition failed.')
    } finally {
      setStatusLoading(false)
    }
  }

  // Handle Cancellation
  const handleOpenCancelModal = (order) => {
    setCancelModalOrder(order)
  }

  const handleConfirmCancellation = async (reason) => {
    if (!cancelModalOrder) return
    setCancelLoading(true)
    try {
      await adminOrderApi.cancelOrder(
        cancelModalOrder.id,
        reason || 'Admin-initiated cancellation'
      )
      setCancelModalOrder(null)
      showFeedback(`Order ${cancelModalOrder.orderNumber} cancelled successfully.`, 'warning')
      fetchOrders()
    } catch (err) {
      alert(err.message || 'Failed to cancel order.')
    } finally {
      setCancelLoading(false)
    }
  }

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 0 }).format(val || 0)

  const totalOrders = pagination.total || 0
  const totalPages = pagination.total_pages || 1

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Breadcrumb Navigation */}
        <AdminBreadcrumb items={[{ label: 'Sales Management' }, { label: 'Orders' }]} />

        {/* Page Header */}
        <AdminPageHeader
          title="Customer Order Management"
          subtitle="Review incoming customer orders, manage status pipelines, and track fulfillment stages."
        >
          <div className="flex items-center gap-2">
            <Link
              to="/admin/payments"
              className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-white text-xs font-bold text-gray-700 transition-colors shadow-xs"
            >
              Payment Verification
            </Link>
            <Link
              to="/admin/shipments"
              className="px-4 py-2 rounded-xl bg-[#103321] hover:bg-[#103321]/90 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5 text-[#95C623]" />
              <span>Logistics Dispatch</span>
            </Link>
          </div>
        </AdminPageHeader>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs animate-fadeIn ${
              feedback.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#95C623]" />
              <span>{feedback.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-gray-400 hover:text-gray-600 font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchOrders}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              Total Orders
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalOrders}
            </div>
            <span className="text-[10px] text-gray-500 block">All recorded orders</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
              Pending Review
            </span>
            <div className="text-xl font-extrabold text-amber-700">
              {isLoading ? '—' : orders.filter((o) => o.orderStatus === 'pending').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Awaiting confirmation</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">
              Processing & QA
            </span>
            <div className="text-xl font-extrabold text-indigo-700">
              {isLoading ? '—' : orders.filter((o) => o.orderStatus === 'processing').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Artisan packaging</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
              In Delivery
            </span>
            <div className="text-xl font-extrabold text-blue-700">
              {isLoading ? '—' : orders.filter((o) => o.orderStatus === 'shipped').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Handed to courier</span>
          </div>
        </div>

        {/* Filter Controls */}
        <OrderFilters
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term)
            setCurrentPage(1)
          }}
          selectedOrderStatus={selectedOrderStatus}
          setSelectedOrderStatus={(st) => {
            setSelectedOrderStatus(st)
            setCurrentPage(1)
          }}
          selectedPaymentStatus={selectedPaymentStatus}
          setSelectedPaymentStatus={(ps) => {
            setSelectedPaymentStatus(ps)
            setCurrentPage(1)
          }}
          dateRange={dateRange}
          setDateRange={(dr) => {
            setDateRange(dr)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalOrders}
        />

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading orders from backend…</p>
          </div>
        )}

        {/* Orders Table */}
        {!isLoading && !error && (
          <OrderTable
            orders={orders}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onChangeStatus={handleOpenStatusModal}
            onCancelOrder={handleOpenCancelModal}
          />
        )}

        {/* Empty State */}
        {!isLoading && !error && orders.length === 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-500">No orders found</p>
            <p className="text-xs text-gray-400">Try adjusting your filters or search term.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Status Transition Modal */}
        {statusModalOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-gray-100 p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-lg text-[#103321]">
                  Advance Order Status
                </h3>
                <p className="text-xs text-gray-500">
                  Order <span className="font-mono font-bold">{statusModalOrder.orderNumber}</span> • Current:{' '}
                  <span className="font-bold text-[#103321]">{statusModalOrder.orderStatus}</span>
                </p>
              </div>

              {statusError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                  {statusError}
                </div>
              )}

              {/* Transition Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700">
                  Select Next Permitted Status
                </label>
                {VALID_ORDER_STATUS_TRANSITIONS[statusModalOrder.orderStatus]?.length > 0 ? (
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white font-medium text-gray-800 outline-none focus:border-[#95C623]"
                  >
                    {VALID_ORDER_STATUS_TRANSITIONS[statusModalOrder.orderStatus].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-xl text-xs text-gray-500">
                    This order is in terminal state ({statusModalOrder.orderStatus}) and cannot be transitioned further.
                  </div>
                )}
              </div>

              {/* Admin Note */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700">
                  Admin Internal Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Quality inspection completed. Package transferred to driver."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-[#95C623] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setStatusModalOrder(null)}
                  disabled={statusLoading}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!nextStatus || statusLoading}
                  onClick={handleCommitStatusChange}
                  className="px-5 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90 shadow-sm disabled:opacity-40 flex items-center gap-1.5"
                >
                  {statusLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Status
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancellation Confirmation Modal */}
        <ConfirmActionModal
          isOpen={Boolean(cancelModalOrder)}
          title={`Cancel Order ${cancelModalOrder?.orderNumber}?`}
          description="Are you sure you want to cancel this order? This will halt any active fulfillment and release reserved inventory."
          warning="Order cancellation is irreversible and will trigger automatic inventory release."
          actionType="danger"
          confirmText={cancelLoading ? 'Cancelling…' : 'Yes, Cancel Order'}
          requireInput={true}
          inputLabel="Reason for Order Cancellation"
          inputPlaceholder="e.g. Customer requested cancellation, out of stock variant, payment timeout..."
          inputRequired={true}
          onConfirm={handleConfirmCancellation}
          onCancel={() => setCancelModalOrder(null)}
        />
      </div>
    </AdminLayout>
  )
}
