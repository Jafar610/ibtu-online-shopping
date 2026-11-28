import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  MessageSquare,
  User,
  Mail,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Save,
  RotateCcw,
  FileText,
  Loader2,
  UserCheck,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import ReplyComposer from '../../components/admin/ReplyComposer'
import adminContactMessageApi from '../../services/api/adminContactMessageApi'

const MESSAGE_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

export default function AdminMessageDetailsPage() {
  const { messageId } = useParams()
  const [messageItem, setMessageItem] = useState(null)
  const [staffList, setStaffList] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [adminNotesText, setAdminNotesText] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [updatingMeta, setUpdatingMeta] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type })
    setTimeout(() => setFeedback(null), 4000)
  }

  const loadMessage = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [msgData, staffData] = await Promise.all([
        adminContactMessageApi.getMessageDetails(messageId),
        adminContactMessageApi.getAssignableStaff().catch(() => []),
      ])
      setMessageItem(msgData)
      setAdminNotesText(msgData?.adminNotes || '')
      setStaffList(staffData || [])
    } catch (err) {
      setError(err.message || 'Failed to load contact message details.')
    } finally {
      setIsLoading(false)
    }
  }, [messageId])

  useEffect(() => {
    loadMessage()
  }, [loadMessage])

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Contact Messages', path: '/admin/messages' },
              { label: 'Loading…' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Loading contact message…</p>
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
              { label: 'Contact Messages', path: '/admin/messages' },
              { label: 'Error' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Failed to Load Inquiry</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={loadMessage}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry</span>
              </button>
              <Link
                to="/admin/messages"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Messages</span>
              </Link>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!messageItem) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <AdminBreadcrumb
            items={[
              { label: 'Customers & Engagement' },
              { label: 'Contact Messages', path: '/admin/messages' },
              { label: 'Not Found' },
            ]}
          />
          <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#103321]">Inquiry Not Found</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              No contact inquiry matching identifier "{messageId}" was found.
            </p>
            <Link
              to="/admin/messages"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#103321]/90"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Messages</span>
            </Link>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const handleStatusChange = async (newStatus) => {
    if (updatingMeta) return
    setUpdatingMeta(true)
    try {
      const updated = await adminContactMessageApi.updateMessage(messageItem.id, {
        message_status: newStatus,
      })
      setMessageItem(updated)
      showFeedback(`Message status updated to "${newStatus}".`)
    } catch (err) {
      showFeedback(err.message || 'Failed to update status.', 'warning')
    } finally {
      setUpdatingMeta(false)
    }
  }

  const handleAssignStaff = async (staffIdValue) => {
    if (updatingMeta) return
    setUpdatingMeta(true)
    try {
      const assignedTo = staffIdValue ? Number(staffIdValue) : null
      const updated = await adminContactMessageApi.updateMessage(messageItem.id, {
        assigned_to: assignedTo,
      })
      setMessageItem(updated)
      showFeedback(
        assignedTo ? 'Inquiry assigned to staff member.' : 'Inquiry unassigned.'
      )
    } catch (err) {
      showFeedback(err.message || 'Failed to update assignment.', 'warning')
    } finally {
      setUpdatingMeta(false)
    }
  }

  const handleSaveNotes = async () => {
    if (savingNotes) return
    setSavingNotes(true)
    try {
      const updated = await adminContactMessageApi.updateMessage(messageItem.id, {
        admin_notes: adminNotesText.trim(),
      })
      setMessageItem(updated)
      setIsEditingNotes(false)
      showFeedback('Internal support notes saved.')
    } catch (err) {
      showFeedback(err.message || 'Failed to save internal notes.', 'warning')
    } finally {
      setSavingNotes(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Customers & Engagement' },
            { label: 'Contact Messages', path: '/admin/messages' },
            { label: `#${messageItem.id}` },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/messages"
              className="p-2 rounded-xl border border-gray-200 hover:bg-white text-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-serif font-extrabold text-2xl text-[#103321]">
                  Inquiry #{messageItem.id}
                </h1>
                <AdminStatusBadge status={messageItem.status} type="message" />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Submitted on {formatDate(messageItem.submissionDate)}
              </p>
            </div>
          </div>

          {/* Status Quick Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            {MESSAGE_STATUSES.map((st) => (
              <button
                key={st.value}
                type="button"
                disabled={updatingMeta || messageItem.status === st.value}
                onClick={() => handleStatusChange(st.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  messageItem.status === st.value
                    ? 'bg-[#103321] text-white'
                    : 'border border-gray-200 text-gray-700 hover:bg-white disabled:opacity-50'
                }`}
              >
                {st.label}
              </button>
            ))}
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
          {/* Left Column (2 cols): Message Content, Internal Notes, Reply Composer */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <MessageSquare className="w-4 h-4 text-[#103321]" />
                <h2 className="font-serif font-bold text-base text-[#103321]">
                  {messageItem.subject}
                </h2>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                {messageItem.message}
              </p>
            </div>

            {/* Private Internal Admin Notes */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#103321]" />
                  <h3 className="font-serif font-bold text-base text-[#103321]">
                    Private Internal Admin Notes
                  </h3>
                </div>
                {!isEditingNotes ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingNotes(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-[#103321] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Notes</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#95C623] hover:text-[#103321] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingNotes ? 'Saving…' : 'Save'}</span>
                  </button>
                )}
              </div>

              {isEditingNotes ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={adminNotesText}
                    onChange={(e) => setAdminNotesText(e.target.value)}
                    placeholder="Add internal notes (private to staff, never exposed publicly)..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs outline-none focus:border-[#95C623] resize-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingNotes(false)}
                      className="px-3 py-1.5 text-xs text-gray-500 font-bold hover:bg-gray-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      className="px-4 py-1.5 bg-[#103321] text-white text-xs font-bold rounded-lg disabled:opacity-50"
                    >
                      {savingNotes ? 'Saving…' : 'Save Notes'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-700 bg-gray-50 p-3.5 rounded-2xl leading-relaxed italic">
                  {messageItem.adminNotes || 'No internal support notes recorded.'}
                </p>
              )}
            </div>

            <ReplyComposer
              recipientEmail={messageItem.email}
              defaultSubject={messageItem.subject}
            />
          </div>

          {/* Right Column: Sender Info & Staff Assignment */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <User className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-sm text-[#103321]">Sender Information</h3>
              </div>
              <div className="space-y-2.5 text-xs">
                <p className="font-bold text-gray-900">{messageItem.senderName}</p>
                <div className="flex items-center gap-2 text-gray-700">
                  <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="break-all">{messageItem.email}</span>
                </div>
                {messageItem.phone && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="font-mono">{messageItem.phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <UserCheck className="w-4 h-4 text-[#103321]" />
                <h3 className="font-serif font-bold text-sm text-[#103321]">Staff Assignment</h3>
              </div>
              <div className="space-y-2 text-xs">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Assigned Staff Member
                </label>
                <select
                  value={messageItem.assignedToId || ''}
                  disabled={updatingMeta}
                  onChange={(e) => handleAssignStaff(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-medium text-gray-700 outline-none focus:border-[#95C623]"
                >
                  <option value="">Unassigned</option>
                  {staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
