import { useState, useEffect, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ChevronLeft,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
  Clock,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import adminUserApi from '../../services/api/adminUserApi'

export default function AdminUserDetailsPage() {
  const { userId } = useParams()
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadUser = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminUserApi.getUserById(userId)
      setUser(data)
    } catch (err) {
      setError(err.message || 'Failed to load staff user details.')
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  const formatDate = (iso) => {
    if (!iso) return 'Never'
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Staff Users', path: '/admin/users' },
            { label: user ? user.name : `User #${userId}` },
          ]}
        />

        <AdminPageHeader
          title={user ? user.name : `Staff Account #${userId}`}
          description="Staff user detail inspection"
          action={
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Staff Users
            </Link>
          }
        />

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#103321] mx-auto mb-2" />
            <p className="text-xs text-gray-500">Loading staff details…</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadUser}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        ) : user ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
              <div className="w-14 h-14 rounded-2xl bg-[#103321] text-[#95C623] font-bold text-lg flex items-center justify-center">
                {user.avatar}
              </div>
              <div>
                <h2 className="font-serif font-bold text-lg text-[#103321]">{user.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#103321]/10 text-[#103321]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {user.roleName}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      user.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {user.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="text-gray-400 font-semibold flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Email
                </span>
                <p className="font-semibold text-gray-900">{user.email}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="text-gray-400 font-semibold flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Phone
                </span>
                <p className="font-semibold text-gray-900">{user.phone || '—'}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="text-gray-400 font-semibold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Registered
                </span>
                <p className="font-semibold text-gray-900">{formatDate(user.createdAt)}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="text-gray-400 font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Last Login
                </span>
                <p className="font-semibold text-gray-900">{formatDate(user.lastLogin)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  )
}
