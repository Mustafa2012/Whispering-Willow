export type ShippingSettings = {
  announcementBarEnabled: boolean
  announcementBarText: string
  deliveryCharge: number
  freeShippingEnabled: boolean
  freeShippingThreshold: number
  bankName: string
  bankAccountName: string
  bankAccountNumber: string
  bankTransferEnabled: boolean
  giftPackagingEnabled: boolean
  giftPackagingPrice: number
}

export const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = {
  announcementBarEnabled: true,
  announcementBarText: '',
  deliveryCharge: 250,
  freeShippingEnabled: true,
  freeShippingThreshold: 5000,
  bankName: 'Meezan Bank',
  bankAccountName: 'Whispering Willow',
  bankAccountNumber: '0000000000',
  bankTransferEnabled: true,
  giftPackagingEnabled: false,
  giftPackagingPrice: 0,
}

export function calculateShippingCharge(subtotal: number, settings: ShippingSettings) {
  if (settings.freeShippingEnabled && subtotal >= settings.freeShippingThreshold) {
    return 0
  }

  return settings.deliveryCharge
}
