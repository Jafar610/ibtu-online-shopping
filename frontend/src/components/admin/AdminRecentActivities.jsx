import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, Loader2, AlertTriangle, RotateCcw } from 'lucide-react'
import adminAuditLogApi from '../../services/api/adminAuditLogApi'

function formatActionLabel(action = '') {
  return String(action)
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function getActionTone(action = '') {
  const lower = String(action).toLowerCase()
  if (lower.includes('create') || lower.includes('approve')) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200'
  }
  if (lower.includes('delete') || lower.includes('reject') || lower.includes('cancel')) {
    return 'bg-rose-50 text-rose-800 border-rose-200'
  }
  if (lower.includes('status') || lower.includes('update')) {
    return 'bg-amber-50 text-amber-800 border-amber-200'
  }
  return 'bg-gray-100 text-gray-700 border-gray-200'
}

export default function AdminRecentActivities() {
  const [logs, setLogs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await adminAuditLogApi.getAuditLogs({ page: 1, limit: 6 })
        if (!cancelled) {
          setLogs(data.logs || [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load recent system activities.')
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
  }, [reloadKey])

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#103321]/10 text-[#103321] flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#103321]">
              Recent System Activities
            </h3>
            <span className="text-[11px] text-gray-400">Latest audit trail events</span>
          </div>
        </div>

        <Link
          to="/admin/audit-logs"
          className="text-xs font-bold text-[#103321] hover:text-[#95C623] flex items-center gap-1 transition-colors"
        >
          <span>All Logs</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="py-10 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#103321] mx-auto mb-2" />
          <p className="text-xs text-gray-400">Loading recent activities…</p>
        </div>
      ) : error ? (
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
      ) : logs.length === 0 ? (
        <div className="py-10 text-center text-xs text-gray-500">
          No system activities recorded yet.
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {logs.map((log) => {
            const actorInitials = (log.actor_name || 'SY').slice(0, 2).toUpperCase()
            const timestamp = log.created_at
              ? new Date(log.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—'

            return (
              <div key={log.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[#103321] text-[#95C623] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {actorInitials}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {log.actor_name || 'System'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getActionTone(
                        log.action
                      )}`}
                    >
                      {formatActionLabel(log.action)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-snug line-clamp-2">
                    {log.description ||
                      `${formatActionLabel(log.action)} on ${log.entity_type || 'record'}${
                        log.entity_id ? ` #${log.entity_id}` : ''
                      }`}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-gray-400">
                    <span className="font-mono">
                      {log.entity_type}
                      {log.entity_id ? ` #${log.entity_id}` : ''}
                    </span>
                    <span>{timestamp}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
