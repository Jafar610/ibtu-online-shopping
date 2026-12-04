import { useState, useEffect } from 'react'
import { categoryApi } from '../../services/api/categoryApi'
import CategoryCard from './CategoryCard'
import SectionHeading from '../common/SectionHeading'

export default function CategorySection({ onSelectCategory }) {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    categoryApi
      .getCatalogCategories()
      .then((cats) => {
        if (!isMounted) return
        if (Array.isArray(cats)) {
          const formatted = cats.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            amharicName: c.amharic_name || c.amharicName || 'ሀበሻ ጥበብ',
            description: c.description || 'Authentic Ethiopian artisan attire and cultural garments.',
            image: c.image || c.image_url || '',
            itemCount: Number(c.product_count ?? c.productCount ?? 0),
          }))
          setItems(formatted)
        } else {
          setItems([])
        }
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
  }, [])

  return (
    <section id="categories" className="py-16 sm:py-24 bg-[#F8F9FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="Curated By Heritage"
          title="Explore Our Collections"
          amharicTitle="የፋሽን ስብስቦቻችንን ይጎብኙ"
          description="Find your style from our carefully selected fashion collections, handwoven by skilled Ethiopian artisans."
        />

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-3xl bg-gray-200/70 animate-pulse aspect-[4/5] sm:aspect-[3/4]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-gray-100 text-sm text-gray-500">
            No collections are currently available.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {items.slice(0, 3).map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onClick={onSelectCategory}
                />
              ))}
            </div>

            {items.length > 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 mt-6 sm:mt-8">
                {items.slice(3).map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    onClick={onSelectCategory}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
