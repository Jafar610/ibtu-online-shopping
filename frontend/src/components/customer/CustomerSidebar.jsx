import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  User,
  MapPin,
  Package,
  Heart,
  ShoppingBag,
  LogOut,
  ChevronRight,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function CustomerSidebar({ onCloseMobile }) {
  const navigate = useNavigate()
  const { logout, user } = useAuth()

  const accountItems = [
    {
      to: '/account',
      label: 'Account Overview',
      icon: LayoutDashboard,
      end: true,
    },
    {
      to: '/account/profile',
      label: 'My Profile',
      icon: User,
    },
    {
      to: '/account/addresses',
      label: 'My Addresses',
      icon: MapPin,
    },
  ]

  const shoppingItems = [
    {
      to: '/account/orders',
      label: 'My Orders',
      icon: Package,
    },
    {
      to: '/wishlist',
      label: 'My Wishlist',
      icon: Heart,
    },
  ]

  const allItems = [...accountItems, ...shoppingItems]

  const handleLogout = () => {
    logout()
    if (onCloseMobile) onCloseMobile()
    navigate('/login', { replace: true })
  }

  const displayName =
    user?.name || `${user?.firstName || 'Customer'} ${user?.lastName || ''}`.trim()
  const initials =
    user?.avatar ||
    `${user?.firstName?.[0] || displayName?.[0] || 'U'}${user?.lastName?.[0] || ''}`.toUpperCase()

  return (
    <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-24 space-y-4">
      {/* Mobile Compact Horizontal Pill Navigation (<lg) */}
      <div className="lg:hidden bg-white p-2 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-1.5 overflow-x-auto">
        {allItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? 'bg-[#103321] text-white shadow-xs'
                    : 'text-gray-600 hover:text-[#103321] hover:bg-gray-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#95C623]' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>

      {/* Desktop Luxury Sidebar Card (>=lg) */}
      <div className="hidden lg:block bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Profile Header with Forest Gradient */}
        <div className="bg-gradient-to-br from-[#103321] to-[#194b31] p-5 text-white relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#95C623]/20 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#95C623] text-[#103321] flex items-center justify-center font-serif font-extrabold text-base shadow-sm ring-2 ring-white/20 shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#95C623]">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Member Sanctuary</span>
              </span>
              <h3 className="font-serif font-bold text-sm text-white truncate mt-0.5">
                {displayName}
              </h3>
              <p className="text-[11px] text-white/70 truncate">
                {user?.email || 'customer@ibtu.com'}
              </p>
            </div>
          </div>
        </div>

        {/* Grouped Navigation */}
        <div className="p-3.5 space-y-5">
          {/* Account Section */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 px-3 py-1 block">
              Account
            </span>
            {accountItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all group ${
                      isActive
                        ? 'bg-[#103321] text-white shadow-xs'
                        : 'text-gray-600 hover:text-[#103321] hover:bg-gray-50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 transition-transform group-hover:scale-105 ${
                            isActive ? 'text-[#95C623]' : 'text-gray-400 group-hover:text-[#103321]'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          isActive
                            ? 'text-[#95C623] translate-x-0.5'
                            : 'text-gray-300 group-hover:text-gray-500'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>

          {/* Shopping Section */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 px-3 py-1 block">
              Shopping &amp; Orders
            </span>
            {shoppingItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all group ${
                      isActive
                        ? 'bg-[#103321] text-white shadow-xs'
                        : 'text-gray-600 hover:text-[#103321] hover:bg-gray-50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 transition-transform group-hover:scale-105 ${
                            isActive ? 'text-[#95C623]' : 'text-gray-400 group-hover:text-[#103321]'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          isActive
                            ? 'text-[#95C623] translate-x-0.5'
                            : 'text-gray-300 group-hover:text-gray-500'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>

          {/* Footer Shortcuts */}
          <div className="pt-3 border-t border-gray-100 space-y-1">
            <NavLink
              to="/shop"
              onClick={onCloseMobile}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:text-[#103321] hover:bg-[#95C623]/15 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4 text-[#103321]" />
                <span>Explore Storefront</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <LogOut className="w-4 h-4 text-rose-500" />
                <span>Sign Out</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
