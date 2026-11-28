import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  User,
  ShoppingBag,
  Calendar,
  AlertTriangle,
  ShieldCheck,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import RatingDisplay from '../../components/admin/RatingDisplay'
import ReviewModerationModal from '../../components/admin/ReviewModerationModal'
import adminReviewApi from '../../services/api/adminReviewApi'

export default function AdminReviewDetailsPage() {
  const { reviewId } = useParams()
  const [review, setReview] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const loadReview = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminReviewApi.getReviewDetails(reviewId)
      setReview(data)
    } catch (err) {
      setError(err.message || 'Failed to load review details.')
    } finally {
      setIsLoading(false)
    }
  }, [reviewId])

  useEffect(() => {
    loadReview()
  }, [loadReview])

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Product Reviews', path: '/admin/reviews' },
              { label: 'Loading…' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading review details…</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Product Reviews', path: '/admin/reviews' },
              { label: 'Error' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Failed to Load Review</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={loadReview}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry</span>
              </button>
              <Link
                to="/admin/reviews"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Reviews</span>
              </Link>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!review) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Product Reviews', path: '/admin/reviews' },
              { label: 'Not Found' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Review Not Found</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              No product review matching identifier "{reviewId}" was found.
            </p>
            <Link
              to="/admin/reviews"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Reviews</span>
            </Link>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const handleApprove = async (id, note) => {
    await adminReviewApi.approveReview(id, note)
    setIsModalOpen(false)
    await loadReview()
    showFeedback('Product review approved and published.')
  }

  const handleReject = async (id, note) => {
    await adminReviewApi.rejectReview(id, note)
    setIsModalOpen(false)
    await loadReview()
    showFeedback('Product review rejected and archived.', 'warning')
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Customers & Engagement' },
            { label: 'Product Reviews', path: '/admin/reviews' },
            { label: `#${review.id}` },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/reviews"
              className="p-2 rounded-xl border border-gray-200 hover:bg-white text-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-serif font-extrabold text-2xl text-[#103321]">
                  Review #{review.id}
                </h1>
                <AdminStatusBadge status={review.status} type="review" />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Submitted on {formatDate(review.date)} • Product:{' '}
                <span className="font-bold text-[#103321]">{review.productName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#103321] hover:bg-[#103321]/90 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#95C623]" />
            <span>Moderate Review</span>
          </button>
        </div>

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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Review Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <RatingDisplay rating={review.rating} size="md" showNumber={true} />
                {review.verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                    <span>Verified Purchase</span>
                  </span>
                )}
              </div>

              {review.title && (
                <h2 className="font-serif font-bold text-lg text-[#103321]">"{review.title}"</h2>
              )}

              <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                {review.body}
              </p>

              {review.moderationNote && (
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Moderation Note
                  </span>
                  <p className="text-gray-800 italic">"{review.moderationNote}"</p>
                  {review.moderatedBy && (
                    <p className="text-[11px] text-gray-500">
                      Moderated by {review.moderatedBy} on {formatDate(review.moderatedAt)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Product & Reviewer */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <ShoppingBag className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-sm text-[#103321]">Product</h3>
              </div>
              <div className="flex items-center gap-3">
                <img
                  src={review.productImage}
                  alt={review.productName}
                  onError={(e) => { e.target.src = '/placeholder-product.png' }}
                  className="w-14 h-14 rounded-xl object-cover border border-gray-100 bg-gray-50 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-bold text-xs text-gray-900 truncate">{review.productName}</p>
                  <p className="text-[11px] text-gray-500">{review.productCategory}</p>
                  <p className="text-[10px] font-mono text-gray-400">Product ID: {review.productId}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <User className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-sm text-[#103321]">Reviewer</h3>
              </div>
              <div className="space-y-1.5 text-xs">
                <p className="font-bold text-gray-900">{review.author}</p>
                {review.reviewerEmail && <p className="text-gray-600">{review.reviewerEmail}</p>}
                <Link
                  to={`/admin/customers/${review.userId}`}
                  className="inline-block text-[#103321] font-bold hover:underline pt-1"
                >
                  View Customer Profile →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <ReviewModerationModal
          isOpen={isModalOpen}
          review={review}
          onClose={() => setIsModalOpen(false)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      </div>
    </AdminLayout>
  )
}
