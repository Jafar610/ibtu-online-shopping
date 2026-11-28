import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  TrendingUp,
  ShoppingBag,
  Coins,
  Users,
  CreditCard,
  AlertTriangle,
  Tag,
  Loader2,
  RotateCcw,
  Info,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import ReportMetricCard from '../../components/admin/ReportMetricCard'
import ReportFilters from '../../components/admin/ReportFilters'
import adminReportApi from '../../services/api/adminReportApi'

export default function AdminReportsPage() {
  const [dateRange, setDateRange] = useState('all')
  const [reportData, setReportData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadReports = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await adminReportApi.getAvailableReportSummary(dateRange)
      setReportData(data)
    } catch (err) {
      setError(err.message || 'Failed to load report metrics from backend.')
    } finally {
      setIsLoading(false)
    }
  }, [dateRange])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const salesByStatus = useMemo(() => {
    const map = {}
    ;(reportData?.orders || []).forEach((o) => {
      const st = o.orderStatus || 'pending'
      if (!map[st]) map[st] = { count: 0, revenue: 0 }
      map[st].count += 1
      if (st !== 'cancelled' && o.paymentStatus === 'paid') {
        map[st].revenue += Number(o.totalAmount) || 0
      }
    })
    return Object.entries(map).map(([status, data]) => ({
      status,
      count: data.count,
      revenue: data.revenue,
    }))
  }, [reportData])

  const summary = reportData?.summary || {
    successfulRevenue: 0,
    totalOrders: 0,
    aov: 0,
    pendingOrders: 0,
    successfulPayments: 0,
    totalCustomers: 0,
    totalCoupons: 0,
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminBreadcrumb
          items={[
            { label: 'Admin', path: '/admin/dashboard' },
            { label: 'Reports & Analytics' },
          ]}
        />

        <AdminPageHeader
          title="Business Reports & Analytics"
          subtitle="Live backend-derived order, payment, customer, and coupon metrics (ETB)."
        />

        <ReportFilters
          dateRange={dateRange}
          setDateRange={setDateRange}
        />

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadReports}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#103321] mx-auto mb-3" />
            <p className="text-xs text-gray-500 font-medium">Calculating report metrics from backend…</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <ReportMetricCard
                title="Successful Paid Revenue"
                value={`${summary.successfulRevenue.toLocaleString()} ETB`}
                icon={Coins}
                subtitle="Paid, non-cancelled orders (sampled)"
                color="emerald"
              />
              <ReportMetricCard
                title="Total Orders"
                value={summary.totalOrders.toLocaleString()}
                icon={ShoppingBag}
                subtitle={`${summary.pendingOrders} pending / confirmed`}
                color="blue"
              />
              <ReportMetricCard
                title="Average Paid Order Value"
                value={`${summary.aov.toLocaleString()} ETB`}
                icon={TrendingUp}
                subtitle="Across paid orders"
                color="indigo"
              />
              <ReportMetricCard
                title="Successful Payments"
                value={summary.successfulPayments.toLocaleString()}
                icon={CreditCard}
                subtitle="Verified & paid transactions"
                color="purple"
              />
              <ReportMetricCard
                title="Registered Customers"
                value={summary.totalCustomers.toLocaleString()}
                icon={Users}
                subtitle="Total customer accounts"
                color="amber"
              />
              <ReportMetricCard
                title="Promotional Coupons"
                value={summary.totalCoupons.toLocaleString()}
                icon={Tag}
                subtitle="Configured in backend"
                color="rose"
              />
            </div>

            {/* Order Status Breakdown */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
              <h3 className="font-serif font-bold text-base text-[#103321]">
                Orders & Paid Revenue by Status
              </h3>
              {salesByStatus.length === 0 ? (
                <p className="text-xs text-gray-500">No orders found for the selected filter.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-500 uppercase text-[11px]">
                        <th className="py-2.5 px-3">Order Status</th>
                        <th className="py-2.5 px-3">Order Count</th>
                        <th className="py-2.5 px-3 text-right">Paid Revenue (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {salesByStatus.map((row) => (
                        <tr key={row.status}>
                          <td className="py-2.5 px-3 font-bold capitalize text-gray-800">
                            {row.status}
                          </td>
                          <td className="py-2.5 px-3 text-gray-700">{row.count}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#103321]">
                            {row.revenue.toLocaleString()} ETB
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Missing Reporting Endpoints Notice */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="font-bold block mb-0.5">
                  Dedicated Reporting Endpoints Unavailable
                </strong>
                Dedicated backend endpoints for historical revenue trends, top-selling product performance, and inventory valuation reports are not yet implemented. Summary metrics above are derived strictly from existing order, payment, customer, and coupon endpoints without fabricated charts.
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}
