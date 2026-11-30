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
  Boxes,
  Shirt,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminBreadcrumb from '../../components/admin/AdminBreadcrumb'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import ReportMetricCard from '../../components/admin/ReportMetricCard'
import ReportFilters from '../../components/admin/ReportFilters'
import SalesOverviewChart from '../../components/admin/SalesOverviewChart'
import adminReportApi from '../../services/api/adminReportApi'

export default function AdminReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [dateRange, setDateRange] = useState('all')
  const [reportData, setReportData] = useState(null)
  const [overviewData, setOverviewData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadReports = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [summaryRes, overviewRes] = await Promise.all([
        adminReportApi.getAvailableReportSummary(dateRange),
        adminReportApi.getReportsOverview(dateRange),
      ])
      setReportData(summaryRes)
      setOverviewData(overviewRes)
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

  const topProducts = overviewData?.top_products || []
  const customers = useMemo(() => reportData?.customers || [], [reportData])
  const coupons = useMemo(() => reportData?.coupons || [], [reportData])

  const customerCohorts = useMemo(() => {
    const active = customers.filter((c) => c.isActive).length
    const repeat = customers.filter((c) => c.orderCount >= 2).length
    const firstTime = customers.filter((c) => c.orderCount === 1).length
    const zeroOrders = customers.filter((c) => c.orderCount === 0).length
    const totalSpend = customers.reduce((s, c) => s + (Number(c.totalSpending) || 0), 0)
    const sorted = [...customers].sort(
      (a, b) => (Number(b.totalSpending) || 0) - (Number(a.totalSpending) || 0) || b.orderCount - a.orderCount
    )
    return { active, repeat, firstTime, zeroOrders, totalSpend, topList: sorted.slice(0, 15) }
  }, [customers])

  const couponStats = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const active = coupons.filter(
      (c) => c.isActive && (!c.expirationDate || new Date(c.expirationDate) >= today)
    ).length
    const expired = coupons.filter(
      (c) => c.expirationDate && new Date(c.expirationDate) < today
    ).length
    const redemptions = coupons.reduce((s, c) => s + (Number(c.usageCount) || 0), 0)
    return { active, expired, redemptions }
  }, [coupons])

  const inventoryVal = overviewData?.inventory_valuation || {
    total_skus: 0,
    total_units: 0,
    out_of_stock_skus: 0,
    low_stock_skus: 0,
    total_valuation_etb: 0,
  }

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Successful Paid Revenue (ETB)', summary.successfulRevenue],
      ['Total Orders', summary.totalOrders],
      ['Average Paid Order Value (ETB)', summary.aov],
      ['Successful Payments', summary.successfulPayments],
      ['Registered Customers', summary.totalCustomers],
      ['Promotional Coupons', summary.totalCoupons],
      ['Active SKUs', inventoryVal.total_skus],
      ['Total Inventory Units', inventoryVal.total_units],
      ['Inventory Valuation (ETB)', inventoryVal.total_valuation_etb],
    ]
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ibtu-report-${dateRange}.csv`
    link.click()
    URL.revokeObjectURL(url)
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
          description="Live backend-derived sales trends, top-selling products, inventory valuation, and order metrics (ETB)."
        />

        <ReportFilters
          activeTab={activeTab}
          onTabChange={setActiveTab}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onReset={() => setDateRange('all')}
          onExportCSV={handleExportCSV}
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
          <div className="space-y-6">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <ReportMetricCard
                  title="Successful Paid Revenue"
                  value={`${summary.successfulRevenue.toLocaleString()} ETB`}
                  icon={Coins}
                  subtitle="Paid, non-cancelled orders"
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
            )}

            {activeTab === 'customers' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <ReportMetricCard
                    title="Total Customers"
                    value={summary.totalCustomers.toLocaleString()}
                    icon={Users}
                    subtitle={`${customerCohorts.active} active accounts`}
                    color="indigo"
                  />
                  <ReportMetricCard
                    title="Repeat Buyers (2+ Orders)"
                    value={customerCohorts.repeat.toLocaleString()}
                    icon={TrendingUp}
                    subtitle={`${customerCohorts.firstTime} first-time buyers`}
                    color="emerald"
                  />
                  <ReportMetricCard
                    title="Registered (No Orders Yet)"
                    value={customerCohorts.zeroOrders.toLocaleString()}
                    icon={ShoppingBag}
                    subtitle="Awaiting first purchase"
                    color="amber"
                  />
                  <ReportMetricCard
                    title="Cohort Lifetime Spend"
                    value={`${customerCohorts.totalSpend.toLocaleString()} ETB`}
                    icon={Coins}
                    subtitle="Across sampled customers"
                    color="purple"
                  />
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#103321]" />
                    <h3 className="font-serif font-bold text-base text-[#103321]">
                      Customer Cohorts Breakdown
                    </h3>
                  </div>

                  {customerCohorts.topList.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">No registered customers found.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 uppercase text-[11px]">
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Cohort Segment</th>
                            <th className="py-2.5 px-3">Orders</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Total Spend (ETB)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {customerCohorts.topList.map((c) => {
                            const segment =
                              c.orderCount >= 2
                                ? 'Repeat Buyer'
                                : c.orderCount === 1
                                ? 'First-Time Buyer'
                                : 'Registered Only'
                            return (
                              <tr key={c.id}>
                                <td className="py-2.5 px-3">
                                  <span className="font-bold text-gray-900 block">{c.name}</span>
                                  <span className="text-[10px] text-gray-400">{c.email}</span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      c.orderCount >= 2
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : c.orderCount === 1
                                        ? 'bg-blue-50 text-blue-700'
                                        : 'bg-gray-100 text-gray-600'
                                    }`}
                                  >
                                    {segment}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-gray-700">
                                  {c.orderCount}
                                </td>
                                <td className="py-2.5 px-3 capitalize text-gray-600">{c.status}</td>
                                <td className="py-2.5 px-3 text-right font-bold text-[#103321]">
                                  {Number(c.totalSpending || 0).toLocaleString()} ETB
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'coupons' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <ReportMetricCard
                    title="Total Coupons"
                    value={summary.totalCoupons.toLocaleString()}
                    icon={Tag}
                    subtitle="Configured promo codes"
                    color="indigo"
                  />
                  <ReportMetricCard
                    title="Active Coupons"
                    value={couponStats.active.toLocaleString()}
                    icon={TrendingUp}
                    subtitle="Currently redeemable"
                    color="emerald"
                  />
                  <ReportMetricCard
                    title="Total Redemptions"
                    value={couponStats.redemptions.toLocaleString()}
                    icon={Coins}
                    subtitle="Total uses recorded"
                    color="blue"
                  />
                  <ReportMetricCard
                    title="Expired Coupons"
                    value={couponStats.expired.toLocaleString()}
                    icon={AlertTriangle}
                    subtitle="Past validity window"
                    color="amber"
                  />
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#103321]" />
                    <h3 className="font-serif font-bold text-base text-[#103321]">
                      Coupons &amp; Vouchers Performance
                    </h3>
                  </div>

                  {coupons.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">No promotional coupons found.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 uppercase text-[11px]">
                            <th className="py-2.5 px-3">Code</th>
                            <th className="py-2.5 px-3">Discount</th>
                            <th className="py-2.5 px-3">Min Order</th>
                            <th className="py-2.5 px-3">Redemptions</th>
                            <th className="py-2.5 px-3">Expires</th>
                            <th className="py-2.5 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {coupons.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2.5 px-3">
                                <span className="font-mono font-bold text-[#103321] block">
                                  {c.code}
                                </span>
                                {c.description && (
                                  <span className="text-[10px] text-gray-400 line-clamp-1">
                                    {c.description}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-gray-800">
                                {c.type === 'percent' ? `${c.value}%` : `${c.value.toLocaleString()} ETB`}
                              </td>
                              <td className="py-2.5 px-3 text-gray-600">
                                {c.minOrderAmount > 0 ? `${c.minOrderAmount.toLocaleString()} ETB` : 'None'}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-gray-700">
                                {c.usageCount} {c.usageLimit ? `/ ${c.usageLimit}` : ''}
                              </td>
                              <td className="py-2.5 px-3 text-gray-600">
                                {c.expirationDate || 'No expiry'}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    c.isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {c.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(activeTab === 'overview' || activeTab === 'sales') && (
              <>
                <SalesOverviewChart />

                {/* Order Status Breakdown */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
                  <h3 className="font-serif font-bold text-base text-[#103321]">
                    Orders &amp; Paid Revenue by Status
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
              </>
            )}

            {(activeTab === 'overview' || activeTab === 'products') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Top-Selling Products */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Shirt className="w-4 h-4 text-[#103321]" />
                    <h3 className="font-serif font-bold text-base text-[#103321]">
                      Top-Selling Products
                    </h3>
                  </div>

                  {topProducts.length === 0 ? (
                    <p className="text-xs text-gray-500 py-4">
                      No product sales recorded in this reporting window.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 uppercase text-[11px]">
                            <th className="py-2.5 px-3">Product</th>
                            <th className="py-2.5 px-3">Units Sold</th>
                            <th className="py-2.5 px-3 text-right">Gross Sales (ETB)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {topProducts.map((p, idx) => (
                            <tr key={`${p.product_id}-${p.sku || idx}`}>
                              <td className="py-2.5 px-3">
                                <span className="font-bold text-gray-900 block">
                                  {p.product_name}
                                </span>
                                <span className="text-[10px] font-mono text-gray-400">
                                  {p.sku || `PROD-${p.product_id}`}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-gray-700">
                                {p.units_sold.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-[#103321]">
                                {p.gross_revenue.toLocaleString()} ETB
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Inventory Valuation */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-[#103321]" />
                    <h3 className="font-serif font-bold text-base text-[#103321]">
                      Inventory Valuation
                    </h3>
                  </div>

                  <div className="p-4 rounded-xl bg-[#103321]/5 border border-[#103321]/10">
                    <span className="text-[11px] font-semibold text-gray-500 block">
                      Total Active Stock Value
                    </span>
                    <span className="font-serif font-extrabold text-2xl text-[#103321]">
                      {inventoryVal.total_valuation_etb.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                      <span className="text-gray-400 block">Active SKUs</span>
                      <strong className="text-base font-bold text-gray-900">
                        {inventoryVal.total_skus.toLocaleString()}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                      <span className="text-gray-400 block">Total Units</span>
                      <strong className="text-base font-bold text-gray-900">
                        {inventoryVal.total_units.toLocaleString()}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                      <span className="text-amber-700 block">Low Stock SKUs</span>
                      <strong className="text-base font-bold text-amber-800">
                        {inventoryVal.low_stock_skus.toLocaleString()}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                      <span className="text-rose-700 block">Out of Stock</span>
                      <strong className="text-base font-bold text-rose-800">
                        {inventoryVal.out_of_stock_skus.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
