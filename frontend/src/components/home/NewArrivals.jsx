import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, PackageOpen } from 'lucide-react'
import { productApi } from '../../services/api/productApi'
import { categoryApi } from '../../services/api/categoryApi'
import ProductGrid from '../product/ProductGrid'

export default function NewArrivals({ onQuickView, activeCategoryFilter = 'all' }) {
  const [selectedFilter, setSelectedFilter] = useState(activeCategoryFilter || 'all')
  const [items, setItems] = useState([])
  const [filterTabs, setFilterTabs] = useState([{ id: 'all', label: 'All Items' }])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setSelectedFilter(activeCategoryFilter || 'all')
  }, [activeCategoryFilter])

  useEffect(() => {
    let isMounted = true
    categoryApi
      .getCatalogCategories()
      .then((cats) => {
        if (!isMounted || !Array.isArray(cats)) return
        const dynamicTabs = cats
          .filter((c) => c?.slug && c?.name)
          .map((c) => ({
            id: c.slug,
            label: c.name,
          }))
        setFilterTabs([{ id: 'all', label: 'All Items' }, ...dynamicTabs])
      })
      .catch(() => {})

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)

    const params = {
      limit: 8,
      sort: 'newest',
    }
    if (selectedFilter && selectedFilter !== 'all') {
      params.category = selectedFilter
    }

    productApi
      .getCatalogProducts(params)
      .then((res) => {
        if (!isMounted) return
        setItems(Array.isArray(res?.products) ? res.products : [])
      })
      .catch(() => {
        if (isMounted) setItems([])
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [selectedFilter])

  return (
    <section id="new-arrivals" className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <h2 className="font-sans text-xl sm:text-2xl font-bold text-[#103321] tracking-tight">
              New Arrivals
            </h2>
            <span className="w-6 h-1 bg-[#95C623] rounded-full hidden sm:inline-block" />
          </div>

          <Link
            to="/shop?sort=newest"
            className="text-xs sm:text-sm font-bold text-[#95C623] hover:text-[#103321] transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6">
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.id
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSelectedFilter(tab.id)}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#103321] text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-2xl bg-gray-100 animate-pulse aspect-[3/4]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 px-6 bg-[#F8F9FA] rounded-2xl border border-gray-100 space-y-3">
            <PackageOpen className="w-10 h-10 text-gray-400 mx-auto" />
            <p className="text-sm font-semibold text-gray-700">
              No products found in this category yet.
            </p>
            {selectedFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className="px-4 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#95C623] hover:text-[#103321] transition-colors cursor-pointer"
              >
                Show All Items
              </button>
            )}
          </div>
        ) : (
          <ProductGrid products={items} onQuickView={onQuickView} />
        )}
      </div>
    </section>
  )
}
