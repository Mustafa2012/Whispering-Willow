import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  getShippingSettings,
  isShippingSettingsDatabaseConfigured,
  shippingSettingsDatabaseHeaders,
  shippingSettingsTableUrl,
} from '@/lib/shipping-settings-server'

async function unauthorized(request: Request) {
  return !(await isAdminRequest(request))
}

export async function GET(request: Request) {
  if (await unauthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }
  if (!isShippingSettingsDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Shipping settings database is not configured.' },
      { status: 503 },
    )
  }

  try {
    return NextResponse.json(await getShippingSettings(), {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to load shipping settings.'
    return NextResponse.json({ error: message }, { status: 503 })
  }
}

export async function PATCH(request: Request) {
  if (await unauthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }
  if (!isShippingSettingsDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Shipping settings database is not configured.' },
      { status: 503 },
    )
  }

  let body: {
    announcementBarEnabled?: boolean
    announcementBarText?: string
    deliveryCharge?: number
    freeShippingEnabled?: boolean
    freeShippingThreshold?: number
    bankName?: string
    bankAccountName?: string
    bankAccountNumber?: string
    bankTransferEnabled?: boolean
    giftPackagingEnabled?: boolean
    giftPackagingPrice?: number
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid shipping settings.' }, { status: 400 })
  }

  if (
    typeof body.announcementBarEnabled !== 'boolean' ||
    typeof body.announcementBarText !== 'string' ||
    body.announcementBarText.length > 300 ||
    typeof body.deliveryCharge !== 'number' ||
    !Number.isFinite(body.deliveryCharge) ||
    body.deliveryCharge < 0 ||
    typeof body.freeShippingEnabled !== 'boolean' ||
    typeof body.freeShippingThreshold !== 'number' ||
    !Number.isFinite(body.freeShippingThreshold) ||
    body.freeShippingThreshold < 0 ||
    typeof body.bankName !== 'string' ||
    body.bankName.length > 120 ||
    typeof body.bankAccountName !== 'string' ||
    body.bankAccountName.length > 120 ||
    typeof body.bankAccountNumber !== 'string' ||
    body.bankAccountNumber.length > 80 ||
    typeof body.bankTransferEnabled !== 'boolean' ||
    typeof body.giftPackagingEnabled !== 'boolean' ||
    typeof body.giftPackagingPrice !== 'number' ||
    !Number.isFinite(body.giftPackagingPrice) ||
    body.giftPackagingPrice < 0
  ) {
    return NextResponse.json(
      { error: 'Enter valid announcement text, bank details, shipping charges, gift packaging price, and a free-shipping threshold.' },
      { status: 400 },
    )
  }
  if (
    body.bankTransferEnabled &&
    (!body.bankName.trim() || !body.bankAccountName.trim() || !body.bankAccountNumber.trim())
  ) {
    return NextResponse.json(
      { error: 'Enter the bank name, account holder, and account number before enabling bank transfer.' },
      { status: 400 },
    )
  }

  try {
    const response = await fetch(
      `${shippingSettingsTableUrl()}?id=eq.true`,
      {
        method: 'PATCH',
        headers: {
          ...shippingSettingsDatabaseHeaders(),
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          announcement_bar_enabled: body.announcementBarEnabled,
          announcement_bar_text: body.announcementBarText.trim(),
          delivery_charge: body.deliveryCharge,
          free_shipping_enabled: body.freeShippingEnabled,
          free_shipping_threshold: body.freeShippingThreshold,
          bank_name: body.bankName.trim(),
          bank_account_name: body.bankAccountName.trim(),
          bank_account_number: body.bankAccountNumber.trim(),
          bank_transfer_enabled: body.bankTransferEnabled,
          gift_packaging_enabled: body.giftPackagingEnabled,
          gift_packaging_price: body.giftPackagingPrice,
          updated_at: new Date().toISOString(),
        }),
      },
    )

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Unable to save shipping settings. Ensure the latest Supabase migrations have been applied.' },
        { status: 500 },
      )
    }

    const updated = (await response.json()) as unknown[]
    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Shipping settings are missing from the store database.' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      announcementBarEnabled: body.announcementBarEnabled,
      announcementBarText: body.announcementBarText.trim(),
      deliveryCharge: body.deliveryCharge,
      freeShippingEnabled: body.freeShippingEnabled,
      freeShippingThreshold: body.freeShippingThreshold,
      bankName: body.bankName.trim(),
      bankAccountName: body.bankAccountName.trim(),
      bankAccountNumber: body.bankAccountNumber.trim(),
      bankTransferEnabled: body.bankTransferEnabled,
      giftPackagingEnabled: body.giftPackagingEnabled,
      giftPackagingPrice: body.giftPackagingPrice,
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to save shipping settings.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
