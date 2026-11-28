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
import MessageFilters from '../../components/admin/MessageFilters'
import MessageTable from '../../components/admin/MessageTable'
import adminContactMessageApi from '../../services/api/adminContactMessageApi'

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState([])
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const fetchMessages = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        sort_by: 'created_at',
        sort_order: sortBy === 'date-asc' ? 'asc' : 'desc',
      }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (selectedStatus !== 'all') params.message_status = selectedStatus

      const data = await adminContactMessageApi.getMessages(params)
      setMessages(data.messages || [])
      setPagination(data.pagination || { total: 0, total_pages: 1 })
    } catch (err) {
      setError(err.message || 'Failed to load contact messages. Please retry.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, pageSize, searchTerm, selectedStatus, sortBy])

  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedStatus('all')
    setSortBy('date-desc')
    setCurrentPage(1)
  }

  const handleUpdateStatus = async (msgItem, nextStatus) => {
    try {
      await adminContactMessageApi.updateMessage(msgItem.id, { message_status: nextStatus })
      showFeedback(`Inquiry status updated to "${nextStatus}".`)
      fetchMessages()
    } catch (err) {
      alert(err.message || 'Failed to update inquiry status.')
    }
  }

  const totalMessages = pagination.total || 0
  const totalPages = pagination.total_pages || 1
  const newCount = messages.filter((m) => m.status === 'new').length
  const resolvedCount = messages.filter((m) => m.status === 'resolved').length

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[{ label: 'Customers & Engagement' }, { label: 'Contact Messages' }]}
        />

        <AdminPageHeader
          title="Customer Inquiries & Contact Messages"
          subtitle="Review customer inquiries received via the contact page, assign staff, and track support resolutions."
        >
          <div className="flex items-center gap-2">
            <Link
              to="/admin/customers"
              className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-white text-xs font-bold text-gray-700 transition-colors shadow-xs"
            >
              Customer Accounts
            </Link>
            <Link
              to="/admin/reviews"
              className="px-4 py-2 rounded-xl bg-[#103321] hover:bg-[#103321]/90 text-white text-xs font-bold transition-all shadow-xs"
            >
              Product Reviews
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
              onClick={fetchMessages}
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
              Total Inquiries
            </span>
            <div className="text-xl font-extrabold text-[#103321]">
              {isLoading ? '—' : totalMessages}
            </div>
            <span className="text-[10px] text-gray-500 block">All contact submissions</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
              New (This Page)
            </span>
            <div className="text-xl font-extrabold text-amber-700">
              {isLoading ? '—' : newCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Awaiting triage</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
              Resolved (This Page)
            </span>
            <div className="text-xl font-extrabold text-emerald-700">
              {isLoading ? '—' : resolvedCount}
            </div>
            <span className="text-[10px] text-gray-500 block">Completed inquiries</span>
          </div>
        </div>

        <MessageFilters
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
          sortBy={sortBy}
          setSortBy={setSortBy}
          onReset={handleResetFilters}
          totalResults={totalMessages}
        />

        {isLoading && (
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading contact messages…</p>
          </div>
        )}

        {!isLoading && !error && (
          <MessageTable
            messages={messages}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onUpdateStatus={handleUpdateStatus}
          />
        )}
      </div>
    </AdminLayout>
  )
}
