import { useState, useEffect, useCallback } from 'react'
import {
  Tag,
  Plus,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
  Coins,
  Clock,
  Sparkles,
  Loader2,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import CouponTable from '../../components/admin/CouponTable'
import CouponFormModal from '../../components/admin/CouponFormModal'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import adminCouponApi from '../../services/api/adminCouponApi'

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [deleteTargetCoupon, setDeleteTargetCoupon] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const fetchCoupons = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = { page: currentPage, limit: 20 }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (selectedStatus === 'active') params.is_active = 'true'
      if (selectedStatus === 'inactive') params.is_active = 'false'

      const data = await adminCouponApi.getCoupons(params)
      let list = data.coupons || []

      if (selectedStatus === 'expired') {
        const now = new Date()
        now.setHours(0, 0, 0, 0)
        list = list.filter((c) => c.expirationDate && new Date(c.expirationDate) < now)
      }

      setCoupons(list)
      setPagination(data.pagination || { total: list.length, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load coupons from backend.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, searchTerm, selectedStatus])

  useEffect(() => {
    fetchCoupons()
  }, [fetchCoupons])

  const totalCoupons = pagination.total || coupons.length
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const activeCoupons = coupons.filter(
    (c) => c.isActive && (!c.expirationDate || new Date(c.expirationDate) >= now)
  ).length
  const totalRedemptions = coupons.reduce((sum, c) => sum + (c.usageCount || 0), 0)
  const expiredCount = coupons.filter(
    (c) => c.expirationDate && new Date(c.expirationDate) < now
  ).length

  const handleOpenCreate = () => {
    setEditingCoupon(null)
    setIsFormModalOpen(true)
  }

  const handleOpenEdit = (coupon) => {
    setEditingCoupon(coupon)
    setIsFormModalOpen(true)
  }

  const handleFormSubmit = async (formData) => {
    try {
      if (editingCoupon) {
        const updated = await adminCouponApi.updateCoupon(editingCoupon.id, formData)
        showFeedback(`Successfully updated coupon ${updated.code}.`)
      } else {
        const created = await adminCouponApi.createCoupon(formData)
        showFeedback(`Successfully created promotional coupon ${created.code}.`)
      }
      setIsFormModalOpen(false)
      setEditingCoupon(null)
      fetchCoupons()
    } catch (err) {
      showFeedback(err.message || 'Failed to save coupon.', 'error')
      throw err
    }
  }

  const handleToggleStatus = async (coupon) => {
    try {
      await adminCouponApi.setCouponStatus(coupon.id, !coupon.isActive)
      showFeedback(
        `Coupon ${coupon.code} is now ${!coupon.isActive ? 'active' : 'inactive'}.`
      )
      fetchCoupons()
    } catch (err) {
      showFeedback(err.message || 'Failed to update coupon status.', 'error')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTargetCoupon) return
    try {
      await adminCouponApi.deleteCoupon(deleteTargetCoupon.id)
      showFeedback(`Coupon ${deleteTargetCoupon.code} deleted successfully.`)
      setDeleteTargetCoupon(null)
      fetchCoupons()
    } catch (err) {
      showFeedback(err.message || 'Failed to delete coupon.', 'error')
      setDeleteTargetCoupon(null)
    }
  }

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedStatus('all')
    setCurrentPage(1)
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Coupons & Discounts' },
          ]}
        />

        <AdminPageHeader
          title="Promotional Coupons & Vouchers"
          description="Manage discount codes, validity windows, and redemption limits persisted in the backend."
          action={
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#103321] text-white text-xs font-semibold rounded-xl hover:bg-[#103321]/90 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#95C623]" />
              Create Coupon
            </button>
          }
        />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
              feedback.type === 'error'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#95C623]" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchCoupons}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#103321]/10 text-[#103321] flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Total Coupons</span>
              <strong className="text-lg font-bold text-gray-900">
                {isLoading ? '—' : totalCoupons}
              </strong>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Active (This Page)</span>
              <strong className="text-lg font-bold text-emerald-700">
                {isLoading ? '—' : activeCoupons}
              </strong>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Total Redemptions</span>
              <strong className="text-lg font-bold text-blue-700">
                {isLoading ? '—' : totalRedemptions}
              </strong>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Expired (This Page)</span>
              <strong className="text-lg font-bold text-amber-700">
                {isLoading ? '—' : expiredCount}
              </strong>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search coupon code or description..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#103321]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value)
                setCurrentPage(1)
              }}
              className="px-3 py-2 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-[#103321]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="expired">Expired</option>
            </select>

            {(searchTerm || selectedStatus !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 text-xs font-semibold text-gray-600 hover:text-[#103321] bg-gray-100 rounded-lg"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading coupons from backend…</p>
          </div>
        ) : (
          <CouponTable
            coupons={coupons}
            onEditCoupon={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            onDeleteCoupon={(c) => setDeleteTargetCoupon(c)}
          />
        )}

        <CouponFormModal
          key={editingCoupon ? `edit-${editingCoupon.id}` : isFormModalOpen ? 'create-open' : 'create-closed'}
          isOpen={isFormModalOpen}
          onClose={() => {
            setIsFormModalOpen(false)
            setEditingCoupon(null)
          }}
          onSubmit={handleFormSubmit}
          coupon={editingCoupon}
        />

        <ConfirmActionModal
          isOpen={Boolean(deleteTargetCoupon)}
          title={`Delete Coupon ${deleteTargetCoupon?.code}?`}
          description="Deleting a coupon is permanent. Coupons with existing order usages cannot be deleted."
          actionType="danger"
          confirmText="Yes, Delete Coupon"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTargetCoupon(null)}
        />
      </div>
    </AdminLayout>
  )
}
