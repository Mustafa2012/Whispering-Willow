import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { FaqSection } from '@/components/faq-section'
import { getShippingSettings } from '@/lib/shipping-settings-server'

export default async function FaqPage() {
  const shippingSettings = await getShippingSettings()

  return (
    <>
      <SiteHeader
        announcementBarEnabled={shippingSettings.announcementBarEnabled}
        freeShippingEnabled={shippingSettings.freeShippingEnabled}
        freeShippingThreshold={shippingSettings.freeShippingThreshold}
      />
      <main>
        <FaqSection />
      </main>
      <SiteFooter />
    </>
  )
}
