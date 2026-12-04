import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AnnouncementBar from '../components/layout/AnnouncementBar'
import Navbar from '../components/layout/Navbar'
import MobileMenu from '../components/layout/MobileMenu'
import SearchOverlay from '../components/layout/SearchOverlay'
import Footer from '../components/layout/Footer'
import CartDrawer from '../components/cart/CartDrawer'
import QuickViewModal from '../components/product/QuickViewModal'
import AIChatButton from '../components/ai/AIChatButton'
import AIChatDrawer from '../components/ai/AIChatDrawer'

import HeroSection from '../components/home/HeroSection'
import CategorySection from '../components/home/CategorySection'
import NewArrivals from '../components/home/NewArrivals'
import PromotionalBanner from '../components/home/PromotionalBanner'
import WhyChooseUs from '../components/home/WhyChooseUs'
import Newsletter from '../components/home/Newsletter'

export default function HomePage() {
  const navigate = useNavigate()
  const [currentLang, setCurrentLang] = useState('EN')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isAIChatOpen, setIsAIChatOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState(null)
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all')

  const handleShopClick = () => {
    const el = document.getElementById('new-arrivals')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleStoryClick = () => {
    navigate('/about')
  }

  const handleSelectCategory = (categorySlug) => {
    if (!categorySlug || categorySlug === 'all') {
      navigate('/shop')
      return
    }
    navigate(`/shop?category=${encodeURIComponent(categorySlug)}`)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#1A1A1A]">
      {/* 1. Slim Announcement Bar */}
      <AnnouncementBar
        currentLang={currentLang}
        onLanguageChange={setCurrentLang}
      />

      {/* 2. Sticky Main Navigation Bar */}
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onSelectCategory={handleSelectCategory}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {/* 3. Hero Banner Section */}
        <HeroSection
          onShopClick={handleShopClick}
          onStoryClick={handleStoryClick}
        />

        {/* 4. Shop by Category Section */}
        <CategorySection onSelectCategory={handleSelectCategory} />

        {/* 5. New Arrivals Section */}
        <NewArrivals
          onQuickView={(product) => setQuickViewProduct(product)}
          activeCategoryFilter={activeCategoryFilter}
        />

        {/* 6. Promotional Heritage Banner */}
        <PromotionalBanner onExplore={handleShopClick} />

        {/* 8. Why Choose ibtu Section */}
        <WhyChooseUs />

        {/* 9. Newsletter Subscription Section */}
        <Newsletter />
      </main>

      {/* 10. Comprehensive Footer */}
      <Footer />

      {/* Global Modals & Drawers */}
      <CartDrawer />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={(product) => setQuickViewProduct(product)}
      />

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onSelectCategory={handleSelectCategory}
      />

      {/* 11. Floating AI Shopping Assistant */}
      <AIChatButton
        isOpen={isAIChatOpen}
        onClick={() => setIsAIChatOpen(true)}
      />

      <AIChatDrawer
        isOpen={isAIChatOpen}
        onClose={() => setIsAIChatOpen(false)}
        onQuickView={(product) => setQuickViewProduct(product)}
      />
    </div>
  )
}
