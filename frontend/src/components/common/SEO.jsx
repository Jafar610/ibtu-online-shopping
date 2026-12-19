import { useEffect } from 'react'

export const SITE_NAME = 'EBTU – ሀበሻን ጥበብ'
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://ebtu.jafarmohamed.com').replace(/\/+$/, '')
export const DEFAULT_OG_IMAGE = `${SITE_URL}/logo.jpg`

function setMetaTag(attrName, attrValue, content) {
  if (!content) return
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonicalLink(href) {
  if (!href) return
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export default function SEO({
  title,
  description,
  canonicalPath,
  image,
  type = 'website',
  noindex = false,
  structuredData = null,
}) {
  const serializedLd = structuredData ? JSON.stringify(structuredData) : ''

  useEffect(() => {
    const fullTitle = title || 'EBTU – Habesha Clothes and Ethiopian Traditional Clothing Online'
    const metaDesc =
      description ||
      'Discover beautiful Habesha Kemis, Ethiopian traditional clothing, and modern Habesha fashion at EBTU. Explore unique Ethiopian clothing collections and shop online.'
    const canonicalUrl = canonicalPath
      ? `${SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
      : `${SITE_URL}${window.location.pathname}`
    const ogImage = image || DEFAULT_OG_IMAGE
    const robotsValue = noindex ? 'noindex, nofollow' : 'index, follow'

    document.title = fullTitle

    setMetaTag('name', 'description', metaDesc)
    setMetaTag('name', 'robots', robotsValue)
    setCanonicalLink(canonicalUrl)

    // Open Graph
    setMetaTag('property', 'og:type', type)
    setMetaTag('property', 'og:site_name', SITE_NAME)
    setMetaTag('property', 'og:title', fullTitle)
    setMetaTag('property', 'og:description', metaDesc)
    setMetaTag('property', 'og:url', canonicalUrl)
    setMetaTag('property', 'og:image', ogImage)

    // Twitter / X Card
    setMetaTag('name', 'twitter:card', 'summary_large_image')
    setMetaTag('name', 'twitter:title', fullTitle)
    setMetaTag('name', 'twitter:description', metaDesc)
    setMetaTag('name', 'twitter:image', ogImage)

    // Structured Data (JSON-LD)
    const existingScripts = document.head.querySelectorAll('script[data-ebtu-seo-ld="true"], script[data-ibtu-seo-ld="true"]')
    existingScripts.forEach((s) => s.remove())

    if (serializedLd) {
      const parsed = JSON.parse(serializedLd)
      const payloads = Array.isArray(parsed) ? parsed : [parsed]
      payloads.forEach((item) => {
        if (!item) return
        const script = document.createElement('script')
        script.type = 'application/ld+json'
        script.setAttribute('data-ebtu-seo-ld', 'true')
        script.textContent = JSON.stringify(item)
        document.head.appendChild(script)
      })
    }

    return () => {
      const scripts = document.head.querySelectorAll('script[data-ebtu-seo-ld="true"], script[data-ibtu-seo-ld="true"]')
      scripts.forEach((s) => s.remove())
    }
  }, [title, description, canonicalPath, image, type, noindex, serializedLd])

  return null
}
