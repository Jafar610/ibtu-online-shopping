import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck, ChevronDown, Check, Globe } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'

const TRANSLATIONS = {
  EN: {
    shippingFull: 'Free Shipping on Orders Over 2000 ETB!',
    shippingShort: 'Free Shipping Over 2000 ETB!',
    badge: 'Nationwide & Diaspora',
    about: 'About',
    contact: 'Contact',
    faq: 'FAQ',
    selectLanguage: 'Select language',
  },
  AM: {
    shippingFull: 'ከ2000 ብር በላይ ለሆኑ ትዕዛዞች ነፃ መላኪያ!',
    shippingShort: 'ከ2000 ብር በላይ ነፃ መላኪያ!',
    badge: 'ሀገር ውስጥ እና ዲያስፖራ',
    about: 'ስለ እኛ',
    contact: 'ያግኙን',
    faq: 'ጥያቄዎች',
    selectLanguage: 'ቋንቋ ይምረጡ',
  },
}

const LANGUAGES = [
  { code: 'EN', shortLabel: 'EN', label: 'English', native: 'English' },
  { code: 'AM', shortLabel: 'አማ', label: 'Amharic', native: 'አማርኛ' },
]

export default function AnnouncementBar({ currentLang, onLanguageChange }) {
  const [isLangOpen, setIsLangOpen] = useState(false)
  const { language, setLanguage } = useLanguage()

  const activeLang = language || currentLang || 'EN'
  const t = TRANSLATIONS[activeLang] || TRANSLATIONS.EN
  const activeLangMeta = LANGUAGES.find((l) => l.code === activeLang) || LANGUAGES[0]

  const handleSelectLanguage = (langCode) => {
    setLanguage(langCode)
    if (onLanguageChange) {
      onLanguageChange(langCode)
    }
    setIsLangOpen(false)
  }

  return (
    <div className="bg-[#95C623] text-[#103321] text-xs font-medium py-2 px-4 border-b border-[#82ad1e]/40 relative z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Free shipping highlight */}
        <div className="flex items-center gap-2 font-semibold">
          <Truck className="w-4 h-4 shrink-0 text-[#103321] animate-pulse" />
          <span className="hidden sm:inline">{t.shippingFull}</span>
          <span className="sm:hidden">{t.shippingShort}</span>
          <span className="hidden md:inline-block bg-[#103321] text-[#95C623] text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ml-1">
            {t.badge}
          </span>
        </div>

        {/* Right: Quick Links & Language Selector */}
        <div className="flex items-center gap-4 sm:gap-6">
          <nav className="hidden md:flex items-center gap-4 text-xs" aria-label="Announcement quick links">
            <Link to="/about" className="hover:text-black transition-colors">
              {t.about}
            </Link>
            <span className="text-[#103321]/30">|</span>
            <Link to="/contact" className="hover:text-black transition-colors">
              {t.contact}
            </Link>
            <span className="text-[#103321]/30">|</span>
            <Link to="/contact#faq" className="hover:text-black transition-colors">
              {t.faq}
            </Link>
          </nav>

          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLangOpen((prev) => !prev)}
              className="flex items-center gap-1.5 font-bold hover:text-black py-0.5 px-2 rounded-md hover:bg-black/5 transition-colors cursor-pointer"
              aria-label={t.selectLanguage}
              aria-expanded={isLangOpen}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{activeLangMeta.shortLabel}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isLangOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLangOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsLangOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-lg shadow-xl border border-gray-100 py-1.5 z-50 text-gray-800 text-xs">
                  {LANGUAGES.map((lang) => (
                    <button
                      type="button"
                      key={lang.code}
                      onClick={() => handleSelectLanguage(lang.code)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#95C623]/10 hover:text-[#103321] transition-colors cursor-pointer"
                    >
                      <span className="font-medium">
                        {lang.label} ({lang.native})
                      </span>
                      {activeLang === lang.code && (
                        <Check className="w-3.5 h-3.5 text-[#103321] font-bold" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
