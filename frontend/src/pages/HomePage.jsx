import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SEO, { SITE_URL, DEFAULT_OG_IMAGE } from '../components/common/SEO'
import AnnouncementBar from '../components/layout/AnnouncementBar'
import Navbar from '../components/layout/Navbar'
import MobileMenu from '../components/layout/MobileMenu'
import SearchOverlay from '../components/layout/SearchOverlay'
import Footer from '../components/layout/Footer'
import CartDrawer from '../components/cart/CartDrawer'
import QuickViewModal from '../components/product/QuickViewModal'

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

  const homeSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'EBTU – ሀበሻን ጥበብ',
      url: SITE_URL,
      logo: DEFAULT_OG_IMAGE,
      email: 'support@ebtu.com',
      telephone: '+251916908010',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Kebele 4, Shema Tera',
        addressLocality: 'Bahir Dar',
        addressCountry: 'ET',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'EBTU – ሀበሻን ጥበብ',
      url: SITE_URL,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/shop?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#1A1A1A]">
      <SEO
        title="EBTU – Habesha Clothes and Ethiopian Traditional Clothing Online"
        description="Discover beautiful Habesha Kemis, Ethiopian traditional clothing, and modern Habesha fashion at EBTU. Explore unique Ethiopian clothing collections and shop online."
        canonicalPath="/"
        structuredData={homeSchemas}
      />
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

        {/* 8. Why Choose ebtu Section */}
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
    </div>
  )
}
