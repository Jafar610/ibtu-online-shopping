import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../product/ProductCard'
import { productApi } from '../../services/api/productApi'

export default function RelatedProducts({ currentProduct, onQuickView, relatedProducts = null }) {
  const [items, setItems] = useState(() => relatedProducts || [])

  useEffect(() => {
    if (relatedProducts) {
      setItems(relatedProducts)
      return
    }

    if (!currentProduct?.id) {
      setItems([])
      return
    }

    let isMounted = true

    const loadRelated = async () => {
      try {
        const prods = await productApi.getRelatedProducts(currentProduct.id, 4)
        if (!isMounted) return
        if (Array.isArray(prods) && prods.length > 0) {
          setItems(prods.filter((p) => p.id !== currentProduct.id).slice(0, 4))
          return
        }

        if (currentProduct.category) {
          const catRes = await productApi.getCatalogProducts({
            category: currentProduct.category,
            limit: 5,
          })
          if (!isMounted) return
          const catMatches = (catRes?.products || [])
            .filter((p) => p.id !== currentProduct.id)
            .slice(0, 4)
          if (catMatches.length > 0) {
            setItems(catMatches)
            return
          }
        }

        const latestRes = await productApi.getCatalogProducts({
          limit: 5,
          sort: 'newest',
        })
        if (!isMounted) return
        const latestMatches = (latestRes?.products || [])
          .filter((p) => p.id !== currentProduct.id)
          .slice(0, 4)
        setItems(latestMatches)
      } catch {
        if (isMounted) setItems([])
      }
    }

    loadRelated()

    return () => {
      isMounted = false
    }
  }, [currentProduct?.id, currentProduct?.category, relatedProducts])

  if (!items || items.length === 0) return null

  return (
    <section>
      <div className="flex items-center justify-between mb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#95C623] block mb-1">
            More to Explore
          </span>
          <h2 className="font-serif text-xl font-bold text-[#103321]">You May Also Like</h2>
        </div>
        <Link
          to={
            currentProduct?.category
              ? `/shop?category=${encodeURIComponent(currentProduct.category)}`
              : '/shop'
          }
          className="text-xs font-bold text-[#103321] hover:text-[#95C623] transition-colors underline underline-offset-2"
        >
          View All →
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {items.map((product) => (
          <div key={product.id}>
            <ProductCard
              product={product}
              onQuickView={onQuickView}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
