import { useState, useEffect } from 'react'
import { Lock, Search, Loader2, AlertTriangle, RotateCcw } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AuditLogTable from '../../components/admin/AuditLogTable'
import AuditLogDetailsModal from '../../components/admin/AuditLogDetailsModal'
import adminAuditLogApi from '../../services/api/adminAuditLogApi'

function normalizeAuditLog(row) {
  return {
    id: row.id,
    timestamp: row.created_at,
    userName: row.actor_name || 'System',
    userEmail: row.actor_email || '',
    userRole: row.actor_role || 'system',
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    description:
      row.description ||
      `${row.action} on ${row.entity_type || 'record'}${row.entity_id ? ` #${row.entity_id}` : ''}`,
    ipAddress: row.ip_address || '127.0.0.1',
    oldValue: row.old_values ?? null,
    newValue: row.new_values ?? null,
  }
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [entityType, setEntityType] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedLog, setSelectedLog] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      setIsLoading(true)
      setError(null)
      try {
        const params = { page, limit: 15 }
        if (debouncedSearch) params.search = debouncedSearch
        if (entityType) params.entity_type = entityType

        const data = await adminAuditLogApi.getAuditLogs(params)
        if (!cancelled) {
          setLogs((data.logs || []).map(normalizeAuditLog))
          setTotalPages(data.pagination?.totalPages || 1)
          setTotalCount(data.pagination?.total || 0)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load audit logs from backend.')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }, 0)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [page, debouncedSearch, entityType, reloadKey])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Audit Logs' },
          ]}
        />

        <AdminPageHeader
          title="System Audit Trail & Security Ledger"
          subtitle="Immutable chronological logs of administrative operations, catalog edits, payment reviews, and user role updates."
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#103321]/10 text-[#103321] border border-[#103321]/20">
              <Lock className="w-3.5 h-3.5 text-[#103321]" />
              Read-Only Security Ledger ({totalCount.toLocaleString()})
            </span>
          </div>
        </AdminPageHeader>

        {/* Filters Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, entity, description, or staff email…"
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-[#103321]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value)
                setPage(1)
              }}
              className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-gray-700 focus:outline-none focus:border-[#103321]"
            >
              <option value="">All Entity Types</option>
              <option value="order">Order</option>
              <option value="payment">Payment</option>
              <option value="shipment">Shipment</option>
              <option value="product">Product</option>
              <option value="category">Category</option>
              <option value="coupon">Coupon</option>
              <option value="review">Review</option>
              <option value="user">User</option>
              <option value="contact_message">Contact Message</option>
            </select>

            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#103321] mx-auto mb-2" />
            <p className="text-xs text-gray-400">Loading system audit logs…</p>
          </div>
        ) : (
          <AuditLogTable
            logs={logs}
            onInspectLog={(log) => setSelectedLog(log)}
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        )}

        <AuditLogDetailsModal
          isOpen={Boolean(selectedLog)}
          onClose={() => setSelectedLog(null)}
          log={selectedLog}
        />
      </div>
    </AdminLayout>
  )
}
