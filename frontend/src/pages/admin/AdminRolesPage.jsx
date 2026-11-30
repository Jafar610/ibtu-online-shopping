import { useState, useEffect, useCallback } from 'react'
import { ShieldCheck, ShieldAlert, Users, Info, Loader2, AlertTriangle, RotateCcw } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import RoleTable from '../../components/admin/RoleTable'
import adminRoleApi from '../../services/api/adminRoleApi'

export default function AdminRolesPage() {
  const [roles, setRoles] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadRoles = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminRoleApi.getRolesAndPermissions()
      setRoles(data.roles || [])
    } catch (err) {
      setError(err.message || 'Failed to load roles and permissions.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRoles()
  }, [loadRoles])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Roles & Permissions' },
          ]}
        />

        <AdminPageHeader
          title="Role-Based Access Control (RBAC)"
          description="Inspect system roles, assigned user counts, and backend-enforced permission matrices."
        />

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadRoles}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-lg bg-[#103321]/10 text-[#103321] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5 text-[#103321]" />
            </div>
            <h4 className="font-bold text-sm text-gray-900">Administrator</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Full administrative authority across store operations, orders, financials, customer relationships, and system configuration.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5 text-emerald-600" />
            </div>
            <h4 className="font-bold text-sm text-gray-900">Data Encoder</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Scoped catalog & inventory access. Strictly restricted from financial approvals, user/role management, settings, and audit logs.
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-2">
            <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center font-bold">
              <Users className="w-5 h-5 text-gray-600" />
            </div>
            <h4 className="font-bold text-sm text-gray-900">Customer</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Zero administrative privilege. Restricted to public storefront browsing, cart, checkout, and self-service account management.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading roles from backend…</p>
          </div>
        ) : (
          <RoleTable roles={roles} />
        )}

        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="font-bold block">Backend Read-Only RBAC Inspection</strong>
            <p className="text-blue-800">
              Roles and permissions are loaded live from the backend (<code className="font-mono">GET /api/admin/roles</code>). Role creation and permission mutation endpoints are not exposed by the backend, so policy editing is disabled to preserve security boundaries.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
