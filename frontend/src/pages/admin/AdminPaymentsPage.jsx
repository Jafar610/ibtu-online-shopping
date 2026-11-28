import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  CreditCard,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  DollarSign,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  RotateCcw,
  AlertCircle,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import PaymentFilters from '../../components/admin/PaymentFilters'
import PaymentTable from '../../components/admin/PaymentTable'
import ReceiptReviewModal from '../../components/admin/ReceiptReviewModal'
import adminPaymentApi from '../../services/api/adminPaymentApi'

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedMethod, setSelectedMethod] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [receiptStatus, setReceiptStatus] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  // Active Receipt Modal
  const [selectedPaymentForReview, setSelectedPaymentForReview] = useState(null)

  // Feedback Notification
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  // Map receipt status UI value → backend verification_status param
  const getVerificationStatusParam = (rs) => {
    if (rs === 'needs_review') return 'awaiting_review'
    if (rs === 'approved') return 'successful'
    if (rs === 'rejected') return 'rejected'
    return undefined
  }

  // Map UI sort → backend params
  const getSortParams = (sort) => {
    if (sort === 'date-desc') return { sort_by: 'created_at', sort_order: 'desc' }
    if (sort === 'date-asc') return { sort_by: 'created_at', sort_order: 'asc' }
    if (sort === 'amount-desc') return { sort_by: 'amount', sort_order: 'desc' }
    if (sort === 'amount-asc') return { sort_by: 'amount', sort_order: 'asc' }
    return { sort_by: 'created_at', sort_order: 'desc' }
  }

  const fetchPayments = useCallback(async () => {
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
      if (selectedMethod !== 'all') params.payment_method = selectedMethod
      if (selectedStatus !== 'all') params.payment_status = selectedStatus
      const vs = getVerificationStatusParam(receiptStatus)
      if (vs) params.verification_status = vs

      const data = await adminPaymentApi.getAllPayments(params)
      setPayments(data.payments || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load payments. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedMethod, selectedStatus, receiptStatus, sortBy])

  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedMethod('all')
    setSelectedStatus('all')
    setReceiptStatus('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  // Handle Receipt Review Actions
  const handleApproveReceipt = async (paymentId) => {
    try {
      await adminPaymentApi.approvePayment(paymentId)
      setSelectedPaymentForReview(null)
      showFeedback('Payment receipt approved. Order payment marked as paid.')
      fetchPayments()
    } catch (err) {
      alert(err.message || 'Approval failed.')
    }
  }

  const handleRejectReceipt = async (paymentId, reason) => {
    try {
      await adminPaymentApi.rejectPayment(paymentId, reason)
      setSelectedPaymentForReview(null)
      showFeedback('Payment receipt rejected.', 'warning')
      fetchPayments()
    } catch (err) {
      alert(err.message || 'Rejection failed.')
    }
  }

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 0 }).format(val || 0)

  const pendingReviewSlips = payments.filter((p) => p.receipt?.reviewStatus === 'pending').length
  const totalPayments = pagination.total || 0
  const totalPages = pagination.total_pages || 1

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Breadcrumb Navigation */}
        <AdminBreadcrumb items={[{ label: 'Sales Management' }, { label: 'Payments' }]} />

        {/* Page Header */}
        <AdminPageHeader
          title="Payment Verification & Reconciliations"
          subtitle="Inspect customer Telebirr, CBE Birr, and Bank Transfer receipts, verify transaction slips, and reconcile orders."
        >
          <div className="flex items-center gap-2">
            <Link
              to="/admin/orders"
              className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-white text-xs font-bold text-gray-700 transition-colors shadow-xs"
            >
              Order Pipeline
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
              onClick={fetchPayments}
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
              Total Transactions
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalPayments}
            </div>
            <span className="text-[10px] text-gray-500 block">All recorded payments</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
              Slips Awaiting Review
            </span>
            <div className="text-xl font-extrabold text-amber-700">
              {isLoading ? '—' : pendingReviewSlips}
            </div>
            <span className="text-[10px] text-gray-500 block">Screenshots to verify</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
              Paid Transactions
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : payments.filter((p) => p.paymentStatus === 'paid').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Successfully collected</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              COD Uncollected
            </span>
            <div className="text-xl font-extrabold text-gray-700">
              {isLoading ? '—' : payments.filter((p) => p.paymentStatus === 'unpaid').length}
            </div>
            <span className="text-[10px] text-gray-500 block">Pay upon delivery</span>
          </div>
        </div>

        {/* Payment Filters */}
        <PaymentFilters
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term)
            setCurrentPage(1)
          }}
          selectedMethod={selectedMethod}
          setSelectedMethod={(m) => {
            setSelectedMethod(m)
            setCurrentPage(1)
          }}
          selectedStatus={selectedStatus}
          setSelectedStatus={(st) => {
            setSelectedStatus(st)
            setCurrentPage(1)
          }}
          receiptStatus={receiptStatus}
          setReceiptStatus={(rs) => {
            setReceiptStatus(rs)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalPayments}
        />

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading payments from backend…</p>
          </div>
        )}

        {/* Payment Table */}
        {!isLoading && !error && (
          <PaymentTable
            payments={payments}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onReviewReceipt={(pmt) => setSelectedPaymentForReview(pmt)}
          />
        )}

        {/* Empty State */}
        {!isLoading && !error && payments.length === 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-3">
            <CreditCard className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-500">No payments found</p>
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

        {/* Receipt Review Modal */}
        <ReceiptReviewModal
          isOpen={Boolean(selectedPaymentForReview)}
          payment={selectedPaymentForReview}
          onClose={() => setSelectedPaymentForReview(null)}
          onApprove={handleApproveReceipt}
          onReject={handleRejectReceipt}
        />
      </div>
    </AdminLayout>
  )
}
