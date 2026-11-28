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
import CustomerFilters from '../../components/admin/CustomerFilters'
import CustomerTable from '../../components/admin/CustomerTable'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import adminCustomerApi from '../../services/api/adminCustomerApi'

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [registrationRange, setRegistrationRange] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  // Status Action Modal
  const [statusTargetCustomer, setStatusTargetCustomer] = useState(null)
  const [statusSubmitting, setStatusSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const getSortParams = (sort) => {
    if (sort === 'date-desc') return { sort_by: 'created_at', sort_order: 'desc' }
    if (sort === 'date-asc') return { sort_by: 'created_at', sort_order: 'asc' }
    if (sort === 'name-asc') return { sort_by: 'first_name', sort_order: 'asc' }
    if (sort === 'name-desc') return { sort_by: 'first_name', sort_order: 'desc' }
    if (sort === 'spending-desc') return { sort_by: 'total_spending', sort_order: 'desc' }
    return { sort_by: 'created_at', sort_order: 'desc' }
  }

  const fetchCustomers = useCallback(async () => {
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
      if (selectedStatus !== 'all') params.status = selectedStatus
      if (registrationRange !== 'all') params.registration_range = registrationRange

      const data = await adminCustomerApi.getCustomers(params)
      setCustomers(data.customers || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load customers. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedStatus, registrationRange, sortBy])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedStatus('all')
    setRegistrationRange('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  const handleOpenToggleStatus = (cust) => {
    setStatusTargetCustomer(cust)
  }

  const handleConfirmStatusChange = async (reason) => {
    if (!statusTargetCustomer || statusSubmitting) return
    const nextIsActive = !statusTargetCustomer.isActive
    setStatusSubmitting(true)
    try {
      await adminCustomerApi.updateCustomer(statusTargetCustomer.id, {
        is_active: nextIsActive,
        reason: reason || (nextIsActive ? 'Account activated by admin' : 'Account deactivated by admin'),
      })
      const label = nextIsActive ? 'Active' : 'Inactive'
      showFeedback(`Customer ${statusTargetCustomer.name} account marked as ${label}.`, nextIsActive ? 'success' : 'warning')
      setStatusTargetCustomer(null)
      fetchCustomers()
    } catch (err) {
      alert(err.message || 'Failed to update customer status.')
    } finally {
      setStatusSubmitting(false)
    }
  }

  const totalCustomers = pagination.total || 0
  const totalPages = pagination.total_pages || 1
  const activeCount = customers.filter((c) => c.isActive).length
  const inactiveCount = customers.filter((c) => !c.isActive).length

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[{ label: 'Customers & Engagement' }, { label: 'Customer Accounts' }]}
        />

        <AdminPageHeader
          title="Customer Account Management"
          subtitle="Monitor registered customer profiles, view order history and addresses, and manage account activation."
        >
          <div className="flex items-center gap-2">
            <Link
              to="/admin/reviews"
              className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-white text-xs font-bold text-gray-700 transition-colors shadow-xs"
            >
              Product Reviews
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
              onClick={fetchCustomers}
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
              Total Customers
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalCustomers}
            </div>
            <span className="text-[10px] text-gray-500 block">Registered customer accounts</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
              Active (This Page)
            </span>
            <div className="text-xl font-extrabold text-emerald-700">
              {isLoading ? '—' : activeCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Permitted to place orders</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">
              Inactive (This Page)
            </span>
            <div className="text-xl font-extrabold text-rose-700">
              {isLoading ? '—' : inactiveCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Deactivated accounts</span>
          </div>
        </div>

        <CustomerFilters
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term)
            setCurrentPage(1)
          }}
          selectedStatus={selectedStatus}
          setSelectedStatus={(st) => {
            setSelectedStatus(st)
            setCurrentPage(1)
          }}
          registrationRange={registrationRange}
          setRegistrationRange={(rr) => {
            setRegistrationRange(rr)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalCustomers}
        />

        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading customer accounts…</p>
          </div>
        )}

        {!isLoading && !error && (
          <CustomerTable
            customers={customers}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onToggleStatus={handleOpenToggleStatus}
          />
        )}

        <ConfirmActionModal
          isOpen={Boolean(statusTargetCustomer)}
          title={
            statusTargetCustomer?.isActive
              ? `Deactivate Account: ${statusTargetCustomer?.name}?`
              : `Activate Account: ${statusTargetCustomer?.name}?`
          }
          description={
            statusTargetCustomer?.isActive
              ? 'Deactivating this customer account will prevent them from logging in and placing new orders.'
              : 'Reactivating this account will restore customer login and ordering access.'
          }
          actionType={statusTargetCustomer?.isActive ? 'danger' : 'primary'}
          confirmText={
            statusSubmitting
              ? 'Updating…'
              : statusTargetCustomer?.isActive
              ? 'Yes, Deactivate Account'
              : 'Yes, Activate Account'
          }
          requireInput={true}
          inputLabel="Audit Reason"
          inputPlaceholder="Reason for account status change..."
          inputRequired={false}
          onConfirm={handleConfirmStatusChange}
          onCancel={() => setStatusTargetCustomer(null)}
        />
      </div>
    </AdminLayout>
  )
}
