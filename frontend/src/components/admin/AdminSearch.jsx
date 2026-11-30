import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Shirt, ShoppingBag, Users, Layers, ArrowRight, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getFilteredAdminNavigation } from '../../data/admin/adminNavigation'
import { productApi } from '../../services/api/productApi'
import { categoryApi } from '../../services/api/categoryApi'
import adminOrderApi from '../../services/api/adminOrderApi'
import adminCustomerApi from '../../services/api/adminCustomerApi'

export default function AdminSearch() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = (user?.role || '').toLowerCase() !== 'data_encoder'

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [results, setResults] = useState({
    pages: [],
    products: [],
    orders: [],
    customers: [],
    categories: [],
  })

  const containerRef = useRef(null)
  const inputRef = useRef(null)

  // Keyboard shortcut: '/' to focus, 'Escape' to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault()
        inputRef.current?.focus()
        setIsOpen(true)
      } else if (e.key === 'Escape') {
        setIsOpen(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Debounced search across pages and backend endpoints
  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setResults({ pages: [], products: [], orders: [], customers: [], categories: [] })
      setIsSearching(false)
      return
    }

    const qLower = trimmed.toLowerCase()
    const navPages = getFilteredAdminNavigation(user?.role || 'admin')
      .flatMap((g) => g.items)
      .filter((item) => item.label.toLowerCase().includes(qLower))
      .slice(0, 4)

    if (trimmed.length < 2) {
      setResults({ pages: navPages, products: [], orders: [], customers: [], categories: [] })
      setIsSearching(false)
      return
    }

    let active = true
    setIsSearching(true)

    const timer = setTimeout(async () => {
      try {
        const requests = [
          productApi.getAdminProducts({ search: trimmed, limit: 4 }).catch(() => ({ products: [] })),
          categoryApi.getCategories({ search: trimmed, limit: 3 }).catch(() => ({ categories: [] })),
          isAdmin
            ? adminOrderApi.getOrders({ search: trimmed, limit: 4 }).catch(() => ({ orders: [] }))
            : Promise.resolve({ orders: [] }),
          isAdmin
            ? adminCustomerApi.getCustomers({ search: trimmed, limit: 4 }).catch(() => ({ customers: [] }))
            : Promise.resolve({ customers: [] }),
        ]

        const [prodRes, catRes, orderRes, custRes] = await Promise.all(requests)

        if (active) {
          setResults({
            pages: navPages,
            products: prodRes.products || [],
            categories: catRes.categories || [],
            orders: orderRes.orders || [],
            customers: custRes.customers || [],
          })
        }
      } finally {
        if (active) setIsSearching(false)
      }
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, isAdmin, user?.role])

  const handleSelect = (path) => {
    setIsOpen(false)
    setQuery('')
    navigate(path)
  }

  const totalHits =
    results.pages.length +
    results.products.length +
    results.categories.length +
    results.orders.length +
    results.customers.length

  return (
    <div ref={containerRef} className="relative w-full max-w-xs sm:max-w-md">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          placeholder="Search products, orders, customers..."
          className="w-full pl-9 pr-14 py-2 rounded-xl border border-gray-200 bg-gray-50/70 text-xs focus:outline-hidden focus:border-[#103321] focus:ring-1 focus:ring-[#103321] focus:bg-white transition-all text-gray-800 placeholder-gray-400"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            className="absolute right-3 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center absolute right-3 px-1.5 py-0.5 text-[10px] font-mono text-gray-400 bg-gray-200/60 rounded border border-gray-300 pointer-events-none">
            /
          </kbd>
        )}
      </div>

      {isOpen && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-50 max-h-96 overflow-y-auto space-y-2">
          {isSearching ? (
            <div className="py-6 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#103321]" />
              <span>Searching…</span>
            </div>
          ) : totalHits === 0 ? (
            <div className="py-6 text-center text-xs text-gray-400">
              No matching pages or records for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <>
              {results.pages.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Pages
                  </div>
                  {results.pages.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelect(p.path)}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-gray-50 flex items-center justify-between text-xs font-semibold text-gray-800 cursor-pointer"
                    >
                      <span>{p.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  ))}
                </div>
              )}

              {results.products.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Products
                  </div>
                  {results.products.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleSelect('/admin/products')}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <Shirt className="w-3.5 h-3.5 text-[#103321] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-gray-900 block truncate">
                          {prod.name}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {Number(prod.price || 0).toLocaleString()} ETB • {prod.productStatus}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.categories.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Categories
                  </div>
                  {results.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelect('/admin/categories')}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-[#103321] shrink-0" />
                      <span className="font-semibold text-gray-900 truncate">{cat.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.orders.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Orders
                  </div>
                  {results.orders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => handleSelect(`/admin/orders/${ord.id}`)}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-[#103321] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="font-mono font-bold text-[#103321] block truncate">
                          {ord.orderNumber}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {ord.customer?.name || 'Customer'} •{' '}
                          {Number(ord.totalAmount || 0).toLocaleString()} ETB
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.customers.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Customers
                  </div>
                  {results.customers.map((cust) => (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => handleSelect(`/admin/customers/${cust.id}`)}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-[#103321] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-gray-900 block truncate">
                          {cust.name}
                        </span>
                        <span className="text-[10px] text-gray-400 truncate block">
                          {cust.email}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
