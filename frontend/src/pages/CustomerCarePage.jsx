import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Truck,
  RotateCcw,
  Ruler,
  ShieldCheck,
  FileText,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import AnnouncementBar from '../components/layout/AnnouncementBar'
import Navbar from '../components/layout/Navbar'
import MobileMenu from '../components/layout/MobileMenu'
import SearchOverlay from '../components/layout/SearchOverlay'
import Footer from '../components/layout/Footer'
import CartDrawer from '../components/cart/CartDrawer'
import QuickViewModal from '../components/product/QuickViewModal'
import SEO, { SITE_URL } from '../components/common/SEO'

const CARE_SECTIONS = {
  shipping: {
    key: 'shipping',
    path: '/shipping',
    title: 'Shipping & Delivery Info',
    subtitle: 'Reliable local courier delivery across Addis Ababa, regional Ethiopia, and worldwide diaspora shipping.',
    icon: Truck,
    highlights: [
      'Free standard shipping on all orders over 2,000 ETB.',
      'Addis Ababa same-day / next-day courier delivery (1–2 business days).',
      'Regional Ethiopian cities: 2–4 business days via express partner.',
      'International & Diaspora delivery: 5–10 business days with tracking.',
    ],
    details: [
      {
        heading: 'Order Processing',
        body: 'Ready-to-ship garments are dispatched within 24 hours of order confirmation. Custom-tailored Habesha Kemis and bespoke Tibeb pieces require 3–5 business days for artisan finishing before dispatch.',
      },
      {
        heading: 'Tracking Your Package',
        body: 'Once your order ships, you can follow every milestone directly from your Customer Dashboard under My Orders > Track Order.',
      },
    ],
  },
  returns: {
    key: 'returns',
    path: '/returns',
    title: 'Returns & Exchanges',
    subtitle: 'Simple, transparent 7-day exchange and return policy for eligible items.',
    icon: RotateCcw,
    highlights: [
      '7-day exchange or return window from the date of delivery.',
      'Items must be unworn, unwashed, and have original tags attached.',
      'Free size exchanges for standard-sized garments in Addis Ababa.',
      'Custom-measured or personalized items are eligible for alteration support.',
    ],
    details: [
      {
        heading: 'How to Request a Return or Exchange',
        body: 'Contact our support team via the Contact Us page or at support@ibtu.com with your order number (e.g., ORD-...) and the reason for exchange or return.',
      },
      {
        heading: 'Refund Processing',
        body: 'Approved refunds are processed back to your original payment method (Telebirr, CBE Birr, Chapa, or bank transfer) within 3–5 business days after inspection.',
      },
    ],
  },
  'size-guide': {
    key: 'size-guide',
    path: '/size-guide',
    title: 'Ethiopian Size Guide',
    subtitle: 'Find your ideal fit across traditional Shemma, Habesha Kemis, and modern tailored silhouettes.',
    icon: Ruler,
    highlights: [
      'S (Small): Chest 86–91 cm | Waist 70–75 cm | Hip 92–97 cm',
      'M (Medium): Chest 92–97 cm | Waist 76–81 cm | Hip 98–103 cm',
      'L (Large): Chest 98–104 cm | Waist 82–88 cm | Hip 104–110 cm',
      'XL (Extra Large): Chest 105–112 cm | Waist 89–96 cm | Hip 111–118 cm',
    ],
    details: [
      {
        heading: 'Traditional Garment Fit Notes',
        body: 'Handwoven Ethiopian cotton (Shemma and Menen) offers breathable comfort with minimal stretch. If you are between sizes on structured dresses or tailored shirts, we recommend choosing the larger size.',
      },
      {
        heading: 'Custom Tailoring',
        body: 'Need exact shoulder, bust, waist, or length measurements? Reach out through our Contact page with your measurements and product name for bespoke tailoring.',
      },
    ],
  },
  privacy: {
    key: 'privacy',
    path: '/privacy',
    title: 'Privacy Policy',
    subtitle: 'How ibtu (ሀበሻን ጥበብ) collects, protects, and uses your personal information.',
    icon: ShieldCheck,
    highlights: [
      'We only collect information required to fulfill orders, deliveries, and customer support.',
      'Your payment credentials are handled securely through verified payment partners.',
      'We never sell or rent your personal contact information to third parties.',
      'You can update your profile and address details anytime in your Account Dashboard.',
    ],
    details: [
      {
        heading: 'Data We Collect',
        body: 'When you create an account or place an order, we store your name, email address, phone number, and delivery address solely to process orders, provide tracking updates, and assist you with support requests.',
      },
      {
        heading: 'Your Rights & Control',
        body: 'You may request access to, correction of, or deletion of your account data at any time by contacting support@ibtu.com.',
      },
    ],
  },
  terms: {
    key: 'terms',
    path: '/terms',
    title: 'Terms & Conditions',
    subtitle: 'Guidelines governing purchases, payments, and use of the ibtu online storefront.',
    icon: FileText,
    highlights: [
      'All prices are listed in Ethiopian Birr (ETB) unless otherwise indicated.',
      'Orders are confirmed once payment or Cash on Delivery verification is completed.',
      'Handwoven Tibeb patterns may exhibit slight artisan variations, reflecting authentic craftsmanship.',
      'Promotional coupons and vouchers are subject to their stated validity and minimum spend terms.',
    ],
    details: [
      {
        heading: 'Orders & Availability',
        body: 'We strive to keep catalog inventory accurate in real time. In the rare event an item becomes unavailable after ordering, we will notify you promptly with alternatives or a full refund.',
      },
      {
        heading: 'Intellectual Property',
        body: 'All ibtu brand assets, product photography, and original design content remain the property of ibtu (ሀበሻን ጥበብ).',
      },
    ],
  },
}

export default function CustomerCarePage({ section = 'shipping' }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState(null)

  const activeSection = CARE_SECTIONS[section] || CARE_SECTIONS.shipping
  const Icon = activeSection.icon

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [section])

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#1A1A1A]">
      <SEO
        title={`${activeSection.title} | IBTU – ሀበሻን ጥበብ`}
        description={activeSection.subtitle}
        canonicalPath={activeSection.path}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: activeSection.title, item: `${SITE_URL}${activeSection.path}` },
          ],
        }}
      />
      <AnnouncementBar />
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-100 py-3">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-2 text-xs text-gray-500">
              <Link to="/" className="hover:text-[#103321] transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#103321] font-semibold">
                {activeSection.title}
              </span>
            </nav>
          </div>
        </div>

        {/* Header */}
        <section className="bg-[#103321] text-white py-12 sm:py-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-tibeb-pattern pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#95C623]/20 border border-[#95C623]/30 text-[#95C623] flex items-center justify-center mx-auto">
              <Icon className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold">
              {activeSection.title}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-2xl mx-auto leading-relaxed">
              {activeSection.subtitle}
            </p>
          </div>
        </section>

        {/* Navigation Tabs + Content */}
        <section className="py-10 sm:py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Quick Switcher across all Customer Care pages */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Object.values(CARE_SECTIONS).map((item) => {
                const isActive = item.key === activeSection.key
                return (
                  <Link
                    key={item.key}
                    to={item.path}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#103321] text-white shadow-xs'
                        : 'bg-white border border-gray-200 text-gray-600 hover:border-[#95C623] hover:text-[#103321]'
                    }`}
                  >
                    {item.title}
                  </Link>
                )
              })}
            </div>

            {/* Highlights Card */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
              <h2 className="font-serif text-xl font-bold text-[#103321]">
                Key Highlights
              </h2>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {activeSection.highlights.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-100 text-xs sm:text-sm text-gray-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#95C623] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-gray-100">
                {activeSection.details.map((block, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <h3 className="font-bold text-sm text-[#103321]">
                      {block.heading}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {block.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-gray-500">
                  Have a specific question about your order?
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    to="/contact#faq"
                    className="text-xs font-bold text-[#103321] hover:text-[#95C623] transition-colors"
                  >
                    View FAQs
                  </Link>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#103321] text-white text-xs font-bold hover:bg-[#95C623] hover:text-[#103321] transition-colors"
                  >
                    <span>Contact Support</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <CartDrawer />
      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onQuickView={(p) => setQuickViewProduct(p)}
      />
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  )
}
