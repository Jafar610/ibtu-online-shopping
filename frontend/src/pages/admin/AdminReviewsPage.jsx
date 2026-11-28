import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import ReviewFilters from '../../components/admin/ReviewFilters'
import ReviewTable from '../../components/admin/ReviewTable'
import ReviewModerationModal from '../../components/admin/ReviewModerationModal'
import adminReviewApi from '../../services/api/adminReviewApi'

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRating, setSelectedRating] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [verifiedFilter, setVerifiedFilter] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  // Modal State
  const [moderatingReview, setModeratingReview] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const getSortParams = (sort) => {
    if (sort === 'date-desc') return { sort_by: 'created_at', sort_order: 'desc' }
    if (sort === 'date-asc') return { sort_by: 'created_at', sort_order: 'asc' }
    if (sort === 'rating-desc') return { sort_by: 'rating', sort_order: 'desc' }
    if (sort === 'rating-asc') return { sort_by: 'rating', sort_order: 'asc' }
    return { sort_by: 'created_at', sort_order: 'desc' }
  }

  const fetchReviews = useCallback(async () => {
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
      if (selectedRating !== 'all') params.rating = selectedRating
      if (selectedStatus !== 'all') params.review_status = selectedStatus
      if (verifiedFilter === 'verified') params.is_verified_purchase = 'true'
      if (verifiedFilter === 'unverified') params.is_verified_purchase = 'false'

      const data = await adminReviewApi.getReviews(params)
      setReviews(data.reviews || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load product reviews. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedRating, selectedStatus, verifiedFilter, sortBy])

  useEffect(() => {
    fetchReviews()
  }, [fetchReviews])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedRating('all')
    setSelectedStatus('all')
    setVerifiedFilter('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  const handleApprove = async (reviewId, note) => {
    await adminReviewApi.approveReview(reviewId, note)
    setModeratingReview(null)
    showFeedback('Product review approved and marked as published.')
    fetchReviews()
  }

  const handleReject = async (reviewId, note) => {
    await adminReviewApi.rejectReview(reviewId, note)
    setModeratingReview(null)
    showFeedback('Product review rejected and archived.', 'warning')
    fetchReviews()
  }

  const totalReviews = pagination.total || 0
  const totalPages = pagination.total_pages || 1
  const pendingCount = reviews.filter((r) => r.status === 'pending').length
  const approvedCount = reviews.filter((r) => r.status === 'approved').length

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[{ label: 'Customers & Engagement' }, { label: 'Product Reviews' }]}
        />

        <AdminPageHeader
          title="Product Review Moderation"
          subtitle="Approve authentic customer feedback, verify purchase badges, and filter out spam or inappropriate reviews."
        >
          <div className="flex items-center gap-2">
            <Link
              to="/admin/customers"
              className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-white text-xs font-bold text-gray-700 transition-colors shadow-xs"
            >
              Customer Accounts
            </Link>
            <Link
              to="/admin/messages"
              className="px-4 py-2 rounded-xl bg-[#103321] hover:bg-[#103321]/90 text-white text-xs font-bold transition-all shadow-xs"
            >
              Contact Messages
            </Link>
          </div>
        </AdminPageHeader>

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

        {error && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchReviews}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              Total Reviews
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalReviews}
            </div>
            <span className="text-[10px] text-gray-500 block">All submitted product reviews</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
              Pending (This Page)
            </span>
            <div className="text-xl font-extrabold text-amber-700">
              {isLoading ? '—' : pendingCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Awaiting moderation</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
              Approved (This Page)
            </span>
            <div className="text-xl font-extrabold text-emerald-700">
              {isLoading ? '—' : approvedCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Visible on storefront</span>
          </div>
        </div>

        <ReviewFilters
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term)
            setCurrentPage(1)
          }}
          selectedRating={selectedRating}
          setSelectedRating={(r) => {
            setSelectedRating(r)
            setCurrentPage(1)
          }}
          selectedStatus={selectedStatus}
          setSelectedStatus={(st) => {
            setSelectedStatus(st)
            setCurrentPage(1)
          }}
          verifiedFilter={verifiedFilter}
          setVerifiedFilter={(vf) => {
            setVerifiedFilter(vf)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalReviews}
        />

        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading product reviews…</p>
          </div>
        )}

        {!isLoading && !error && (
          <ReviewTable
            reviews={reviews}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onModerateReview={(rev) => setModeratingReview(rev)}
          />
        )}

        <ReviewModerationModal
          isOpen={Boolean(moderatingReview)}
          review={moderatingReview}
          onClose={() => setModeratingReview(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      </div>
    </AdminLayout>
  )
}
