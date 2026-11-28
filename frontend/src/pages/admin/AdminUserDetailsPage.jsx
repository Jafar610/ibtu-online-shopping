import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Info } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'

export default function AdminUserDetailsPage() {
  const { userId } = useParams()

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Staff Users', path: '/admin/users' },
            { label: `User #${userId}` },
          ]}
        />

        <AdminPageHeader
          title={`Staff Account #${userId}`}
          subtitle="Staff user detail inspection"
        >
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Staff Users
          </Link>
        </AdminPageHeader>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-8">
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-bold block mb-1">
                Staff User Details API Not Implemented
              </strong>
              <p>
                No <code className="font-mono">GET /api/admin/users/:id</code> or <code className="font-mono">PATCH /api/admin/users/:id</code> backend endpoint exists. Mock user records have been removed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
