import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Story } from '@/components/story'
import { getShippingSettings } from '@/lib/shipping-settings-server'

export default async function OurStoryPage() {
  const shippingSettings = await getShippingSettings()

  return (
    <>
      <SiteHeader
        announcementBarEnabled={shippingSettings.announcementBarEnabled}
        freeShippingEnabled={shippingSettings.freeShippingEnabled}
        freeShippingThreshold={shippingSettings.freeShippingThreshold}
      />
      <main className="bg-background">
        <Story />
      </main>
      <SiteFooter />
    </>
  )
}
