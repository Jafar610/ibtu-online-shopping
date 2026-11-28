import { Link } from 'react-router-dom'
import { Info, ShieldCheck } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'

export default function AdminUsersPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Staff Users' },
          ]}
        />

        <AdminPageHeader
          title="Staff User Management"
          subtitle="Manage administrative and data-encoder staff accounts and role assignments."
        >
          <Link
            to="/admin/roles"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50"
          >
            <ShieldCheck className="w-4 h-4 text-[#103321]" />
            <span>Inspect RBAC Roles</span>
          </Link>
        </AdminPageHeader>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-8">
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5 leading-relaxed">
              <strong className="font-bold block text-sm">
                Staff User Management API Not Yet Implemented
              </strong>
              <p>
                The backend currently provides <code className="font-mono">/api/admin/customers</code> for customer accounts and <code className="font-mono">/api/admin/roles</code> for RBAC role inspection, but does not expose <code className="font-mono">/api/admin/users</code> endpoints for listing, creating, or modifying staff accounts.
              </p>
              <p className="text-amber-800">
                Local mock staff persistence has been removed to prevent simulated account creation or role escalation outside backend authorization.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
