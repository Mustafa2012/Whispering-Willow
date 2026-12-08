import { SiteHeader } from '@/components/site-header'
import { ProductGrid } from '@/components/product-grid'
import { SiteFooter } from '@/components/site-footer'
import { StoreReviews } from '@/components/store-reviews'
import { BannerCarousel } from '@/components/banner-carousel'
import { CategoryCarousel } from '@/components/category-carousel'
import { getCategories } from '@/lib/categories-server'
import { getProducts } from '@/lib/products-server'
import { getPublishedReviews } from '@/lib/reviews-server'
import { getShippingSettings } from '@/lib/shipping-settings-server'

export default async function Page({ searchParams }: { searchParams: Promise<{ search?: string | string[] }> }) {
  const [products, reviews, shippingSettings, categories, params] = await Promise.all([
    getProducts(),
    getPublishedReviews(),
    getShippingSettings(),
    getCategories(),
    searchParams,
  ])
  const searchQuery = typeof params.search === 'string' ? params.search.trim() : ''

  return (
    <>
      <SiteHeader
        announcementBarEnabled={shippingSettings.announcementBarEnabled}
        announcementBarText={shippingSettings.announcementBarText}
        freeShippingEnabled={shippingSettings.freeShippingEnabled}
        freeShippingThreshold={shippingSettings.freeShippingThreshold}
        giftPackagingEnabled={shippingSettings.giftPackagingEnabled}
        categories={categories}
      />
      <main>
        {searchQuery ? (
          <ProductGrid products={products} categories={categories} initialSearch={searchQuery} />
        ) : (
          <>
            <BannerCarousel />
            <CategoryCarousel products={products} categories={categories} />
            <ProductGrid products={products} categories={categories} />
          </>
        )}
        <StoreReviews reviews={reviews} />
      </main>
      <SiteFooter categories={categories} />
    </>
  )
}
