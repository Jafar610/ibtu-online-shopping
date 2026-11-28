import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  MapPin,
  ShoppingBag,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  Clock,
  Mail,
  Phone,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  Edit2,
  Save,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import adminCustomerApi from '../../services/api/adminCustomerApi'

export default function AdminCustomerDetailsPage() {
  const { customerId } = useParams()
  const [customer, setCustomer] = useState(null)
  const [addresses, setAddresses] = useState([])
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const [statusSubmitting, setStatusSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  // Permitted profile editing (first_name, last_name, phone)
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const loadCustomer = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminCustomerApi.getCustomerDetails(customerId)
      setCustomer(data.customer)
      setAddresses(data.addresses || [])
      setOrders(data.orders || [])
      setFirstName(data.customer?.firstName || '')
      setLastName(data.customer?.lastName || '')
      setPhone(data.customer?.phone === '—' ? '' : data.customer?.phone || '')
    } catch (err) {
      setError(err.message || 'Failed to load customer profile.')
    } finally {
      setIsLoading(false)
    }
  }, [customerId])

  useEffect(() => {
    loadCustomer()
  }, [loadCustomer])

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Customers', path: '/admin/customers' },
              { label: 'Loading…' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading customer profile…</p>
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
              { label: 'Customers', path: '/admin/customers' },
              { label: 'Error' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Failed to Load Customer</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={loadCustomer}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry</span>
              </button>
              <Link
                to="/admin/customers"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Customers</span>
              </Link>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!customer) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Customers', path: '/admin/customers' },
              { label: 'Not Found' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Customer Profile Not Found</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              No customer record matching identifier "{customerId}" was found.
            </p>
            <Link
              to="/admin/customers"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Customers</span>
            </Link>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const isInactive = !customer.isActive

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 0 }).format(val || 0)

  const formatDate = (isoStr) => {
    if (!isoStr) return 'N/A'
    try {
      return new Date(isoStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoStr
    }
  }

  const handleToggleStatusCommit = async (reason) => {
    if (statusSubmitting) return
    const nextIsActive = !customer.isActive
    setStatusSubmitting(true)
    try {
      await adminCustomerApi.updateCustomer(customer.id, {
        is_active: nextIsActive,
        reason: reason || (nextIsActive ? 'Activated by admin' : 'Deactivated by admin'),
      })
      setStatusModalOpen(false)
      await loadCustomer()
      showFeedback(
        `Customer account status updated to "${nextIsActive ? 'Active' : 'Inactive'}".`,
        nextIsActive ? 'success' : 'warning'
      )
    } catch (err) {
      alert(err.message || 'Failed to update customer status.')
    } finally {
      setStatusSubmitting(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (profileSaving) return
    setProfileSaving(true)
    try {
      await adminCustomerApi.updateCustomer(customer.id, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim() || null,
      })
      setIsEditingProfile(false)
      await loadCustomer()
      showFeedback('Customer contact details updated successfully.')
    } catch (err) {
      showFeedback(err.message || 'Failed to update customer details.', 'warning')
    } finally {
      setProfileSaving(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Customers & Engagement' },
            { label: 'Customers', path: '/admin/customers' },
            { label: customer.name },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/customers"
              className="p-2 rounded-xl border border-gray-200 hover:bg-white text-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-serif font-extrabold text-2xl text-[#103321]">
                  {customer.name}
                </h1>
                <AdminStatusBadge status={customer.status} type="account" />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Registered {formatDate(customer.registrationDate)} • System ID:{' '}
                <span className="font-mono">{customer.id}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusModalOpen(true)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                isInactive
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'border border-rose-200 text-rose-700 hover:bg-rose-50'
              }`}
            >
              {isInactive ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Activate Account</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Deactivate Account</span>
                </>
              )}
            </button>
          </div>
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
          {/* Left Column: Profile & Addresses */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#103321]" />
                  <h3 className="font-serif font-bold text-sm text-[#103321]">Customer Profile</h3>
                </div>
                {!isEditingProfile && (
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-[#103321] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                      First Name
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#95C623]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#95C623]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 outline-none focus:border-[#95C623]"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-3 py-1.5 rounded-lg text-gray-600 font-bold hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="px-4 py-1.5 rounded-lg bg-[#103321] text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{profileSaving ? 'Saving…' : 'Save'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center gap-2.5 text-gray-700">
                    <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="break-all font-medium">{customer.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-700">
                    <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="font-mono">{customer.phone}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>Registered: {formatDate(customer.registrationDate)}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-gray-600">
                    <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>Last Login: {formatDate(customer.lastLogin)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Saved Addresses */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <MapPin className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-sm text-[#103321]">
                  Saved Addresses ({addresses.length})
                </h3>
              </div>

              {addresses.length === 0 ? (
                <p className="text-xs text-gray-500 italic">No saved addresses on file.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-3 rounded-2xl border border-gray-100 bg-gray-50/70 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900">{addr.recipientName}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#103321]/10 text-[#103321]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600">{addr.addressLine1}</p>
                      <p className="text-gray-500">
                        {addr.city}, {addr.region} ({addr.country})
                      </p>
                      <p className="text-gray-500 font-mono text-[11px]">{addr.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary & History */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                  Total Orders
                </span>
                <div className="text-2xl font-extrabold text-[#103321]">{customer.orderCount}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                  Total Spending
                </span>
                <div className="text-2xl font-extrabold text-[#103321]">
                  {formatCurrency(customer.totalSpending)}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-base text-[#103321]">
                  Order History ({orders.length})
                </h3>
              </div>

              {orders.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  This customer has not placed any orders yet.
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4 text-xs hover:bg-gray-50/70"
                    >
                      <div className="space-y-1">
                        <Link
                          to={`/admin/orders/${ord.id}`}
                          className="font-mono font-bold text-[#103321] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{ord.orderNumber}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <p className="text-[11px] text-gray-500">{formatDate(ord.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <AdminStatusBadge status={ord.orderStatus} type="order" />
                        <AdminStatusBadge status={ord.paymentStatus} type="payment" />
                      </div>
                      <div className="font-extrabold text-[#103321]">
                        {formatCurrency(ord.totalAmount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <ConfirmActionModal
          isOpen={statusModalOpen}
          title={
            isInactive
              ? `Activate Account: ${customer.name}?`
              : `Deactivate Account: ${customer.name}?`
          }
          description={
            isInactive
              ? 'Reactivating this customer account will restore login and ordering access.'
              : 'Deactivating this customer account will block login and new orders.'
          }
          actionType={isInactive ? 'primary' : 'danger'}
          confirmText={statusSubmitting ? 'Updating…' : isInactive ? 'Activate Account' : 'Deactivate Account'}
          requireInput={true}
          inputLabel="Audit Reason"
          inputPlaceholder="Reason for account status update..."
          inputRequired={false}
          onConfirm={handleToggleStatusCommit}
          onCancel={() => setStatusModalOpen(false)}
        />
      </div>
    </AdminLayout>
  )
}
