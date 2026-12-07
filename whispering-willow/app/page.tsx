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

export default async function Page() {
  const [products, reviews, shippingSettings, categories] = await Promise.all([
    getProducts(),
    getPublishedReviews(),
    getShippingSettings(),
    getCategories(),
  ])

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
        <BannerCarousel />
        <CategoryCarousel products={products} categories={categories} />
        <ProductGrid products={products} categories={categories} />
        <StoreReviews reviews={reviews} />
      </main>
      <SiteFooter categories={categories} />
    </>
  )
}
