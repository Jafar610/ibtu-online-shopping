import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  CreditCard,
  Boxes,
  ShoppingBag,
  Star,
  Mail,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import adminNotificationApi from '../../services/api/adminNotificationApi'

const READ_STORAGE_KEY = 'ibtu_admin_read_notifications'
const DISMISSED_STORAGE_KEY = 'ibtu_admin_dismissed_notifications'

const ICON_MAP = {
  payment: CreditCard,
  inventory: Boxes,
  order: ShoppingBag,
  review: Star,
  message: Mail,
}

function getStoredSet(key) {
  try {
    const raw = localStorage.getItem(key)
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr : [])
  } catch {
    return new Set()
  }
}

function saveStoredSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]))
  } catch {
    // ignore storage errors
  }
}

function formatRelativeTime(isoStr) {
  if (!isoStr) return 'Recently'
  const date = new Date(isoStr)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function AdminNotificationMenu() {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [readIds, setReadIds] = useState(() => getStoredSet(READ_STORAGE_KEY))
  const [dismissedIds, setDismissedIds] = useState(() => getStoredSet(DISMISSED_STORAGE_KEY))
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const menuRef = useRef(null)

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setIsLoading(true)
      setError(null)
      try {
        const list = await adminNotificationApi.getNotifications()
        if (active) {
          setNotifications(list)
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load notifications.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }, 0)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [reloadKey])

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const visibleNotifications = notifications.filter((n) => !dismissedIds.has(n.id))
  const unreadCount = visibleNotifications.filter((n) => !readIds.has(n.id)).length

  const handleToggleOpen = () => {
    const nextOpen = !isOpen
    setIsOpen(nextOpen)
    if (nextOpen) {
      setReloadKey((k) => k + 1)
    }
  }

  const handleNotificationClick = (n) => {
    const nextRead = new Set(readIds)
    nextRead.add(n.id)
    setReadIds(nextRead)
    saveStoredSet(READ_STORAGE_KEY, nextRead)
    setIsOpen(false)
    if (n.link) {
      navigate(n.link)
    }
  }

  const handleMarkAllRead = () => {
    const nextRead = new Set(readIds)
    visibleNotifications.forEach((n) => nextRead.add(n.id))
    setReadIds(nextRead)
    saveStoredSet(READ_STORAGE_KEY, nextRead)
  }

  const handleClear = () => {
    const nextDismissed = new Set(dismissedIds)
    visibleNotifications.forEach((n) => nextDismissed.add(n.id))
    setDismissedIds(nextDismissed)
    saveStoredSet(DISMISSED_STORAGE_KEY, nextDismissed)
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={handleToggleOpen}
        className="relative p-2 rounded-xl text-gray-500 hover:text-[#103321] hover:bg-gray-100 transition-colors cursor-pointer"
        title="Admin Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-100 p-4 z-50 animate-fadeIn space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <h4 className="font-serif font-bold text-sm text-[#103321]">
                System Notifications
              </h4>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-[#103321] hover:text-[#95C623] cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          {isLoading && visibleNotifications.length === 0 ? (
            <div className="py-8 text-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#103321] mx-auto mb-2" />
              <p className="text-xs text-gray-400">Checking store alerts…</p>
            </div>
          ) : error ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-xs text-rose-600">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#103321] text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
            </div>
          ) : visibleNotifications.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No pending store alerts right now.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-gray-50 pr-1 space-y-1">
              {visibleNotifications.map((n) => {
                const Icon = ICON_MAP[n.type] || Bell
                const isRead = readIds.has(n.id)

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left p-2.5 rounded-xl transition-colors flex items-start gap-3 cursor-pointer ${
                      !isRead ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#103321]/10 text-[#103321] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-3.5 h-3.5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 leading-tight">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                        {n.description}
                      </p>
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
            <span>Live Store Alerts</span>
            {visibleNotifications.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="hover:text-red-600 transition-colors cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
