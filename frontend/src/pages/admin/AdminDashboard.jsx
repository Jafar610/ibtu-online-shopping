import { useState, useEffect, useCallback } from 'react'
import { Calendar, Sparkles, AlertTriangle, RotateCcw, ShoppingBag, Clock, CreditCard, Users, Package, Star } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminStatCard from '../../components/admin/AdminStatCard'
import SalesOverviewChart from '../../components/admin/SalesOverviewChart'
import AdminQuickAction from '../../components/admin/AdminQuickAction'
import AdminRecentOrders from '../../components/admin/AdminRecentOrders'
import adminReportApi from '../../services/api/adminReportApi'
import { useAuth } from '../../context/AuthContext'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [metrics, setMetrics] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const roleName = user?.role === 'data_encoder' ? 'Data Encoder' : 'Administrator'
  const isDataEncoder = user?.role === 'data_encoder'

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminReportApi.getDashboardMetrics()
      setMetrics(data)
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics from backend.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const summaryCards = [
    {
      id: 'orders',
      title: 'Total Orders',
      value: isLoading ? '—' : metrics ? metrics.totalOrders.toLocaleString() : 'Unavailable',
      icon: ShoppingBag,
      description: 'All recorded orders',
      color: 'emerald',
    },
    {
      id: 'pending-orders',
      title: 'Pending Orders',
      value: isLoading ? '—' : metrics ? metrics.pendingOrdersCount.toLocaleString() : 'Unavailable',
      icon: Clock,
      description: 'Awaiting confirmation',
      color: 'amber',
    },
    {
      id: 'pending-payments',
      title: 'Receipts to Review',
      value: isLoading ? '—' : metrics ? metrics.pendingPaymentsCount.toLocaleString() : 'Unavailable',
      icon: CreditCard,
      description: 'Awaiting verification',
      color: 'blue',
    },
    {
      id: 'users',
      title: 'Total Users',
      value: isLoading ? '—' : metrics ? metrics.totalUsers.toLocaleString() : 'Unavailable',
      icon: Users,
      description: 'Registered accounts',
      color: 'indigo',
    },
    {
      id: 'products',
      title: 'Catalog Products',
      value: isLoading ? '—' : metrics ? metrics.totalProducts.toLocaleString() : 'Unavailable',
      icon: Package,
      description: 'Total product records',
      color: 'purple',
    },
    {
      id: 'pending-reviews',
      title: 'Pending Reviews',
      value: isLoading ? '—' : metrics ? metrics.pendingReviewsCount.toLocaleString() : 'Unavailable',
      icon: Star,
      description: 'Awaiting moderation',
      color: 'rose',
    },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* 1. Welcome Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-radial from-[#103321] to-[#0b2417] text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#95C623]/20 rounded-full blur-2xl pointer-events-none" />

          <div className="space-y-2 z-10">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#95C623] text-[#103321]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Control Console</span>
              </span>
              <span className="text-xs text-gray-300 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#95C623]" />
                <span>{todayFormatted}</span>
              </span>
            </div>

            <h1 className="font-serif font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
              Welcome back, {user?.name || user?.firstName || 'Administrator'}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-300 max-w-xl leading-relaxed">
              Live overview of catalog, customer orders, payment verifications, and reviews for the IBTU platform.
            </p>
          </div>

          <div className="z-10 shrink-0">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 text-xs space-y-1">
              <span className="text-gray-300 block text-[11px]">Active Session Role</span>
              <span className="font-bold text-[#95C623] text-sm block">
                {roleName} Privileges
              </span>
              <span className="text-[10px] text-gray-400 block">
                {isDataEncoder ? 'Catalog & Inventory Scope' : 'Full Store Control'}
              </span>
            </div>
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
              onClick={loadDashboard}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* 2. Key Metrics Statistics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {summaryCards.map((stat) => (
            <AdminStatCard
              key={stat.id}
              title={stat.title}
              value={stat.value}
              icon={stat.icon}
              description={stat.description}
              color={stat.color}
            />
          ))}
        </div>

        {/* 3. Sales Performance Chart */}
        <SalesOverviewChart />

        {/* 4. Quick Actions */}
        <AdminQuickAction />

        {/* 5. Recent Orders */}
        <AdminRecentOrders
          orders={metrics?.recentOrders || []}
          isLoading={isLoading}
        />
      </div>
    </AdminLayout>
  )
}
