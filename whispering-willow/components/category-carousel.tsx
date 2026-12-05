'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import type { StoreCategory } from '@/lib/categories'
import { PRODUCT_CATEGORIES, type Product } from '@/lib/products'

type CategoryCarouselProps = {
  products: Product[]
  categories: StoreCategory[]
}

export function CategoryCarousel({ products, categories: storeCategories }: CategoryCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const trailingCategories = ['Anklets', 'Accessories']
  const configuredCategories = storeCategories.map((category) => category.name)
  const categories = [
    ...configuredCategories.filter((category) => !trailingCategories.includes(category)),
    ...PRODUCT_CATEGORIES.filter((category) =>
      !trailingCategories.includes(category) &&
      !configuredCategories.includes(category) &&
      products.some((product) => product.isActive !== false && product.category === category),
    ),
    ...Array.from(new Set(products
      .filter((product) => product.isActive !== false)
      .map((product) => product.category)))
      .filter((category) => !configuredCategories.includes(category) && !PRODUCT_CATEGORIES.some((knownCategory) => knownCategory === category))
      .sort((left, right) => left.localeCompare(right)),
    ...trailingCategories,
  ]
  const slides = Array.from(new Set(categories)).map((name) => {
    const categoryProducts = products
      .filter((product) => product.isActive !== false && product.category === name)
      .sort((left, right) => Number(right.isBestSeller === true) - Number(left.isBestSeller === true))
    const fallbackImage = name === 'Anklets' ? '/images/Gem Bracelet.jpg' : '/images/heart earing.jpg'
    const displayImage = storeCategories.find((category) => category.name === name)?.image
    return { name, image: displayImage || categoryProducts[0]?.image || fallbackImage }
  })

  if (!slides.length) return null

  const scroll = (direction: -1 | 1) => {
    carouselRef.current?.scrollBy({
      left: direction * (carouselRef.current.clientWidth * 0.8),
      behavior: 'smooth',
    })
  }

  return (
    <section id="categories" aria-label="Shop by category" className="bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative">
          <div
            ref={carouselRef}
            className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth"
            aria-label="Shop by category"
          >
            {slides.map(({ name, image }) => (
              <a
                key={name}
                href={`/?category=${encodeURIComponent(name)}#shop`}
                className="group relative aspect-square w-[62vw] max-w-[280px] shrink-0 snap-start overflow-hidden rounded-2xl bg-secondary sm:w-[calc((100%-2rem)/3)] sm:max-w-none lg:w-[calc((100%-3rem)/4)]"
              >
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-5 bottom-5 font-serif text-2xl text-white drop-shadow sm:text-3xl">
                  {name}
                </span>
              </a>
            ))}
          </div>
          {slides.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => scroll(-1)}
                aria-label="Previous categories"
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground shadow-md transition-colors hover:bg-background"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                aria-label="Next categories"
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground shadow-md transition-colors hover:bg-background"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
