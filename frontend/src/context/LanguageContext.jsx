import { createContext, useContext, useState, useEffect } from 'react'

const STORAGE_KEY = 'ibtu_lang'
const VALID_LANGS = ['EN', 'AM']

const LanguageContext = createContext({
  language: 'EN',
  setLanguage: () => {},
})

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return VALID_LANGS.includes(saved) ? saved : 'EN'
    } catch {
      return 'EN'
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // Ignore storage errors in restricted environments
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'AM' ? 'am' : 'en'
    }
  }, [language])

  const setLanguage = (lang) => {
    if (VALID_LANGS.includes(lang)) {
      setLanguageState(lang)
    }
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
