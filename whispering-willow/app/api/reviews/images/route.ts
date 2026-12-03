import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import { getCustomerSession } from '@/lib/customer-auth'
import { hasCustomerPlacedOrder } from '@/lib/customer-orders'

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
}
const maxImageSize = 5 * 1024 * 1024
const maxVideoSize = 25 * 1024 * 1024

export async function POST(request: Request) {
  const isAdmin = await isAdminRequest(request)
  const customer = isAdmin ? null : await getCustomerSession(request)
  if (!isAdmin && !customer) return NextResponse.json({ error: 'Sign in to upload review images.' }, { status: 401 })
  if (!isAdmin) {
    try {
      if (!(await hasCustomerPlacedOrder(customer?.email))) {
        return NextResponse.json({ error: 'Place an order before submitting a review.' }, { status: 403 })
      }
    } catch {
      return NextResponse.json({ error: 'Unable to verify your order history.' }, { status: 503 })
    }
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return NextResponse.json({ error: 'Review image uploads are not configured.' }, { status: 503 })
  if (Number(request.headers.get('content-length')) > 77 * 1024 * 1024) {
    return NextResponse.json({ error: 'The total upload must be 75 MB or smaller.' }, { status: 413 })
  }

  const files = (await request.formData()).getAll('files')
  if (!files.length || files.length > 3 || files.some((file) => !(file instanceof File))) {
    return NextResponse.json({ error: 'Choose between one and three review attachments.' }, { status: 400 })
  }

  const mediaFiles = files as File[]
  const invalidType = mediaFiles.some((file) => !allowedTypes[file.type])
  if (invalidType) return NextResponse.json({ error: 'Use JPEG, PNG, WebP, GIF, MP4, WebM, or MOV files.' }, { status: 400 })
  if (mediaFiles.some((file) => file.size > (file.type.startsWith('video/') ? maxVideoSize : maxImageSize))) {
    return NextResponse.json({ error: 'Images must be 5 MB or smaller and videos must be 25 MB or smaller.' }, { status: 400 })
  }

  const paths: string[] = []
  for (const file of mediaFiles) {
    const extension = allowedTypes[file.type]
    const path = `${isAdmin ? 'admin' : customer!.id}/${randomUUID()}.${extension}`
    const encodedPath = path.split('/').map(encodeURIComponent).join('/')
    const response = await fetch(`${supabaseUrl}/storage/v1/object/review-images/${encodedPath}`, {
      method: 'POST',
      headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`, 'Content-Type': file.type, 'x-upsert': 'false' },
      body: await file.arrayBuffer(),
    })
    if (!response.ok) return NextResponse.json({ error: 'Unable to upload a review attachment.' }, { status: 500 })
    paths.push(path)
  }

  return NextResponse.json({ imagePaths: paths }, { status: 201 })
}