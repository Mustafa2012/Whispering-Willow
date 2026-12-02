import { SiteHeader } from '@/components/site-header'
import { ProductGrid } from '@/components/product-grid'
import { SiteFooter } from '@/components/site-footer'
import { StoreReviews } from '@/components/store-reviews'
import { BannerCarousel } from '@/components/banner-carousel'
import { getProducts } from '@/lib/products-server'
import { getPublishedReviews } from '@/lib/reviews-server'

export default async function Page() {
  const [products, reviews] = await Promise.all([getProducts(), getPublishedReviews()])

  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-secondary/30">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 md:pt-16">
            <div className="flex flex-col items-center text-center">
              <span className="text-xs uppercase tracking-[0.25em] text-primary">
                Choose quality, not clutter
              </span>
              <h1 className="mt-3 font-serif text-4xl tracking-tight text-foreground md:text-5xl">
                Jewelry that whispers stories
              </h1>
            </div>
          </div>
        </section>
        <BannerCarousel />
        <ProductGrid products={products} />
        <StoreReviews reviews={reviews} />
      </main>
      <SiteFooter />
    </>
  )
}
