import { useState, useEffect } from 'react'
import { BarChart3, Loader2, AlertTriangle, RotateCcw } from 'lucide-react'
import adminReportApi from '../../services/api/adminReportApi'

export default function SalesOverviewChart() {
  const [months, setMonths] = useState(6)
  const [metric, setMetric] = useState('revenue')
  const [trendData, setTrendData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await adminReportApi.getSalesTrends(months)
        if (!cancelled) {
          setTrendData(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load sales & order performance trends.')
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
  }, [months, reloadKey])

  const series = trendData?.series || []
  const summary = trendData?.summary || {
    total_revenue: 0,
    total_orders: 0,
    paid_orders: 0,
  }

  const maxValue = series.reduce((max, item) => {
    const val = metric === 'revenue' ? Number(item.revenue || 0) : Number(item.total_orders || 0)
    return val > max ? val : max
  }, 0)

  const hasActivity = series.some(
    (item) => Number(item.revenue || 0) > 0 || Number(item.total_orders || 0) > 0
  )

  return (
    <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-xs space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#103321]/10 text-[#103321] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#103321]">
              Sales &amp; Order Performance
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Monthly financial &amp; order trend analytics (ETB)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                metric === 'revenue'
                  ? 'bg-[#103321] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#103321]'
              }`}
            >
              Revenue (ETB)
            </button>
            <button
              type="button"
              onClick={() => setMetric('orders')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                metric === 'orders'
                  ? 'bg-[#103321] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#103321]'
              }`}
            >
              Orders
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs font-semibold">
            {[6, 12].map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setMonths(range)}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  months === range
                    ? 'bg-white text-[#103321] shadow-xs'
                    : 'text-gray-600 hover:text-[#103321]'
                }`}
              >
                {range}M
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Period Summary Pills */}
      {!isLoading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="px-4 py-3 rounded-2xl bg-[#103321]/5 border border-[#103321]/10">
            <span className="text-[11px] font-semibold text-gray-500 block">
              Paid Revenue ({months}M)
            </span>
            <span className="font-serif font-bold text-lg text-[#103321]">
              {Number(summary.total_revenue || 0).toLocaleString()} ETB
            </span>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-gray-50 border border-gray-100">
            <span className="text-[11px] font-semibold text-gray-500 block">
              Total Orders ({months}M)
            </span>
            <span className="font-serif font-bold text-lg text-gray-900">
              {Number(summary.total_orders || 0).toLocaleString()}
            </span>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-[#95C623]/10 border border-[#95C623]/25">
            <span className="text-[11px] font-semibold text-gray-600 block">
              Paid Orders ({months}M)
            </span>
            <span className="font-serif font-bold text-lg text-[#103321]">
              {Number(summary.paid_orders || 0).toLocaleString()}
            </span>
          </div>
        </div>
      )}

      {/* Body */}
      {isLoading ? (
        <div className="py-14 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#103321] mx-auto mb-2" />
          <p className="text-xs text-gray-400">Loading monthly sales trends…</p>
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
      ) : (
        <div className="space-y-3">
          <div className="h-56 flex items-end gap-2 sm:gap-3 pt-6 pb-2 px-2 border-b border-gray-100">
            {series.map((item) => {
              const value =
                metric === 'revenue'
                  ? Number(item.revenue || 0)
                  : Number(item.total_orders || 0)
              const heightPct = maxValue > 0 ? Math.max(value > 0 ? 6 : 2, Math.round((value / maxValue) * 100)) : 2

              return (
                <div
                  key={item.month}
                  className="flex-1 h-full flex flex-col items-center justify-end group relative min-w-0"
                >
                  {/* Hover Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-2 z-20 bg-[#103321] text-white text-[10px] rounded-lg px-2.5 py-1.5 shadow-md whitespace-nowrap">
                    <div className="font-bold text-[#95C623]">{item.label}</div>
                    <div>Revenue: {Number(item.revenue || 0).toLocaleString()} ETB</div>
                    <div>
                      Orders: {item.total_orders} ({item.paid_orders} paid)
                    </div>
                  </div>

                  {/* Value Label */}
                  <span className="text-[10px] font-semibold text-gray-500 mb-1 truncate max-w-full">
                    {value > 0
                      ? metric === 'revenue'
                        ? value >= 1000
                          ? `${(value / 1000).toFixed(1)}k`
                          : value.toLocaleString()
                        : value
                      : '0'}
                  </span>

                  {/* Bar */}
                  <div className="w-full max-w-10 h-40 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        value > 0
                          ? 'bg-gradient-to-t from-[#103321] to-[#95C623] group-hover:opacity-90'
                          : 'bg-gray-100'
                      }`}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Month X-Axis Labels */}
          <div className="flex items-center gap-2 sm:gap-3 px-2">
            {series.map((item) => (
              <div
                key={item.month}
                className="flex-1 text-center text-[11px] font-semibold text-gray-500 truncate"
                title={item.label}
              >
                {item.shortLabel}
              </div>
            ))}
          </div>

          {!hasActivity && (
            <p className="text-center text-[11px] text-gray-400 pt-1">
              No recorded orders in the selected {months}-month window yet.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
