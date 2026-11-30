import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import PermissionMatrix from '../../components/admin/PermissionMatrix'
import adminRoleApi from '../../services/api/adminRoleApi'

export default function AdminRoleDetailsPage() {
  const { roleId } = useParams()
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadRoleData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminRoleApi.getRolesAndPermissions()
      setRoles(data.roles || [])
      setPermissions(data.permissions || [])
    } catch (err) {
      setError(err.message || 'Failed to load role details.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRoleData()
  }, [loadRoleData])

  const role = useMemo(() => {
    return roles.find((r) => r.id === roleId || r.roleKey === roleId)
  }, [roles, roleId])

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Admin', path: '/admin/dashboard' },
              { label: 'Roles & Permissions', path: '/admin/roles' },
              { label: 'Loading…' },
            ]}
          />
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading role policies…</p>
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
              { label: 'Admin', path: '/admin/dashboard' },
              { label: 'Roles & Permissions', path: '/admin/roles' },
              { label: 'Error' },
            ]}
          />
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
            <h2 className="text-lg font-bold text-gray-900">Failed to Load Role</h2>
            <p className="text-xs text-gray-500">{error}</p>
            <button
              type="button"
              onClick={loadRoleData}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#103321] text-white text-xs font-bold rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!role) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Admin', path: '/admin/dashboard' },
              { label: 'Roles & Permissions', path: '/admin/roles' },
              { label: 'Role Not Found' },
            ]}
          />
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-xs">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Role Definition Not Found</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              The requested role with ID "{roleId}" does not exist in the system RBAC catalog.
            </p>
            <Link
              to="/admin/roles"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#103321] text-white text-xs font-semibold rounded-xl hover:bg-[#103321]/90 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Return to Roles & Permissions
            </Link>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Roles & Permissions', path: '/admin/roles' },
            { label: role.name },
          ]}
        />

        <AdminPageHeader
          title={`${role.name} Role Policies`}
          description={`Read-only inspection of backend permissions for the ${role.roleKey} role.`}
          action={
            <Link
              to="/admin/roles"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Roles
            </Link>
          }
        />

        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#103321]/10 text-[#103321] flex items-center justify-center font-bold text-lg shrink-0">
                {role.roleKey === 'admin' ? (
                  <ShieldCheck className="w-6 h-6 text-[#103321]" />
                ) : role.roleKey === 'data_encoder' ? (
                  <ShieldAlert className="w-6 h-6 text-emerald-600" />
                ) : (
                  <Users className="w-6 h-6 text-gray-600" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{role.name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{role.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-gray-100 font-semibold text-gray-700">
                {role.userCount} Active Users
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                {role.permissions?.length || 0} Assigned Permissions
              </span>
            </div>
          </div>
        </div>

        <PermissionMatrix
          role={role}
          allPermissions={permissions}
          readOnly={true}
        />
      </div>
    </AdminLayout>
  )
}
