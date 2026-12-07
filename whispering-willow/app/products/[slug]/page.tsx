import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ProductDetail } from '@/components/product-detail'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getCategories } from '@/lib/categories-server'
import { slugifyProductName } from '@/lib/products'
import { getProducts } from '@/lib/products-server'
import { getShippingSettings } from '@/lib/shipping-settings-server'

type ProductPageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = (await getProducts()).find((item) => slugifyProductName(item.name) === slug)
  return { title: product ? `${product.name} — Whispering Willow` : 'Jewelry — Whispering Willow' }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const [products, shippingSettings, categories] = await Promise.all([
    getProducts(),
    getShippingSettings(),
    getCategories(),
  ])
  const product = products.find((item) => slugifyProductName(item.name) === slug)
  if (!product || product.isActive === false) notFound()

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
      <ProductDetail
        product={product}
        bestSellerProducts={products.filter((item) => item.isActive !== false && item.isBestSeller)}
      />
      <SiteFooter categories={categories} />
    </>
  )
}