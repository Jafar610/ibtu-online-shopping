import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import UserFilters from '../../components/admin/UserFilters'
import UserTable from '../../components/admin/UserTable'
import UserFormModal from '../../components/admin/UserFormModal'
import adminUserApi from '../../services/api/adminUserApi'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRole, setSelectedRole] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        sort_by: sortBy,
      }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (selectedRole !== 'all') params.role = selectedRole
      if (selectedStatus !== 'all') params.status = selectedStatus

      const data = await adminUserApi.getUsers(params)
      setUsers(data.users || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load staff accounts.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedRole, selectedStatus, sortBy])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedRole('all')
    setSelectedStatus('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  const handleFormSubmit = async (formData) => {
    try {
      if (editingUser) {
        await adminUserApi.updateUser(editingUser.id, formData)
        showFeedback(`Updated staff account for ${formData.firstName} ${formData.lastName}.`)
      } else {
        await adminUserApi.createUser(formData)
        showFeedback(`Created staff account for ${formData.firstName} ${formData.lastName}.`)
      }
      setIsFormOpen(false)
      setEditingUser(null)
      fetchUsers()
    } catch (err) {
      showFeedback(err.message || 'Failed to save staff account.', 'error')
    }
  }

  const handleToggleStatus = async (user) => {
    try {
      const nextActive = !user.isActive
      await adminUserApi.updateUser(user.id, { is_active: nextActive })
      showFeedback(
        `Account for ${user.name} is now ${nextActive ? 'Active' : 'Inactive'}.`
      )
      fetchUsers()
    } catch (err) {
      showFeedback(err.message || 'Failed to update account status.', 'error')
    }
  }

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
          description="Manage administrative and data-encoder staff accounts and role assignments."
          action={
            <div className="flex items-center gap-2">
              <Link
                to="/admin/roles"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                <ShieldCheck className="w-4 h-4 text-[#103321]" />
                <span>Inspect RBAC Roles</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null)
                  setIsFormOpen(true)
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#95C623]" />
                <span>Add Staff User</span>
              </button>
            </div>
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
            <span>{feedback.msg}</span>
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
              onClick={fetchUsers}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        <UserFilters
          searchTerm={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val)
            setCurrentPage(1)
          }}
          selectedRole={selectedRole}
          onRoleChange={(val) => {
            setSelectedRole(val)
            setCurrentPage(1)
          }}
          selectedStatus={selectedStatus}
          onStatusChange={(val) => {
            setSelectedStatus(val)
            setCurrentPage(1)
          }}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onReset={handleResetFilters}
          totalResults={pagination.total || 0}
        />

        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading staff accounts…</p>
          </div>
        ) : (
          <UserTable
            users={users}
            onEditUser={(u) => {
              setEditingUser(u)
              setIsFormOpen(true)
            }}
            onToggleStatus={handleToggleStatus}
            currentPage={currentPage}
            totalPages={pagination.total_pages || 1}
            onPageChange={setCurrentPage}
          />
        )}

        <UserFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false)
            setEditingUser(null)
          }}
          onSubmit={handleFormSubmit}
          user={editingUser}
        />
      </div>
    </AdminLayout>
  )
}
