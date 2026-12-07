import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { FaqSection } from '@/components/faq-section'
import { getCategories } from '@/lib/categories-server'
import { getShippingSettings } from '@/lib/shipping-settings-server'

export default async function FaqPage() {
  const [shippingSettings, categories] = await Promise.all([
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
        <FaqSection />
      </main>
      <SiteFooter categories={categories} />
    </>
  )
}
