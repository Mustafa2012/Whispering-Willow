'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { PRODUCT_CATEGORIES, slugifyProductName, type Product } from '@/lib/products'

type CategoryCarouselProps = {
  products: Product[]
}

export function CategoryCarousel({ products }: CategoryCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const bestSellers = products.filter((product) => product.isActive !== false && product.isBestSeller)
  const categories = [
    ...PRODUCT_CATEGORIES.filter((category) => products.some((product) => product.isActive !== false && product.category === category)),
    ...Array.from(new Set(products
      .filter((product) => product.isActive !== false)
      .map((product) => product.category)))
      .filter((category) => !PRODUCT_CATEGORIES.some((knownCategory) => knownCategory === category))
      .sort((left, right) => left.localeCompare(right)),
  ]
  const slides = categories.map((name) => {
    const categoryProducts = products
      .filter((product) => product.isActive !== false && product.category === name)
      .sort((left, right) => Number(right.isBestSeller === true) - Number(left.isBestSeller === true))
    return { name, image: categoryProducts[0]?.image || '/placeholder.svg' }
  })

  if (!slides.length) return null

  const scroll = (direction: -1 | 1) => {
    carouselRef.current?.scrollBy({
      left: direction * (carouselRef.current.clientWidth * 0.8),
      behavior: 'smooth',
    })
  }

  return (
    <section aria-label="Shop best sellers and categories" className="bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {bestSellers.length ? (
          <div className="mb-10 sm:mb-12">
            <h2 className="mb-4 font-serif text-2xl text-foreground sm:mb-5 sm:text-3xl">
              Best Sellers
            </h2>
            <div className="hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:gap-4">
              {bestSellers.map((product) => (
                <a
                  key={product.id ?? product.name}
                  href={`/products/${slugifyProductName(product.name)}`}
                  className="group relative aspect-square w-[38vw] max-w-[180px] shrink-0 snap-start overflow-hidden rounded-xl bg-secondary sm:w-[calc((100%-3rem)/4)] sm:max-w-none lg:w-[calc((100%-5rem)/6)]"
                >
                  <img
                    src={product.image || '/placeholder.svg'}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-3 bottom-3 line-clamp-2 font-serif text-base text-white drop-shadow sm:text-lg">
                    {product.name}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ) : null}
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
