import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  createProduct,
  deleteProduct,
  getProducts,
  isProductDatabaseConfigured,
  updateProduct,
} from '@/lib/products-server'
import type { Product } from '@/lib/products'

function normalizeSizes(value: unknown) {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value
    .filter((size): size is string => typeof size === 'string')
    .map((size) => size.trim())
    .filter(Boolean)))
}

function validSizes(sizes: string[]) {
  return sizes.length <= 20 && sizes.every((size) => size.length <= 30)
}

function normalizeImages(value: unknown, fallback: string) {
  if (!Array.isArray(value)) return [fallback]
  const images = value.filter((image): image is string => typeof image === 'string').map((image) => image.trim()).filter(Boolean)
  return images.length ? images : [fallback]
}

export async function GET() {
  try {
    return NextResponse.json(await getProducts())
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load products.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!isProductDatabaseConfigured()) {
    return NextResponse.json({ error: 'Product administration is not configured.' }, { status: 503 })
  }

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }

  try {
    const product = (await request.json()) as Partial<Product>
    const name = product.name?.trim()
    const category = product.category?.trim()
    const description = product.description?.trim()
    const requestedSizes = normalizeSizes(product.sizes)
    const sizes = category?.toLowerCase() === 'rings' && requestedSizes.length === 0 ? ['6', '7', '8'] : requestedSizes
    const images = normalizeImages(product.images, product.image?.trim() || '/placeholder.svg')

    if (!name || !category || !description || !validSizes(sizes)) {
      return NextResponse.json(
        { error: 'Enter a name, category, description, and up to 20 valid size options.' },
        { status: 400 },
      )
    }

    await createProduct({
      name,
      category,
      price: typeof product.price === 'number' && Number.isFinite(product.price) ? product.price : 0,
      description,
      image: images[0],
      images,
      sizes,
      isBestSeller: product.isBestSeller === true,
    })

    return NextResponse.json({ success: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to save product.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!isProductDatabaseConfigured()) {
    return NextResponse.json({ error: 'Product administration is not configured.' }, { status: 503 })
  }

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }

  try {
    const { id } = (await request.json()) as { id?: number }

    if (typeof id !== 'number' || !Number.isInteger(id)) {
      return NextResponse.json({ error: 'A valid product is required.' }, { status: 400 })
    }

    await deleteProduct(id)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Unable to delete product.' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  if (!isProductDatabaseConfigured()) {
    return NextResponse.json({ error: 'Product administration is not configured.' }, { status: 503 })
  }

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }

  try {
    const product = (await request.json()) as Partial<Product>
    const id = product.id
    const name = product.name?.trim()
    const category = product.category?.trim()
    const description = product.description?.trim()
    const requestedSizes = normalizeSizes(product.sizes)
    const sizes = category?.toLowerCase() === 'rings' && requestedSizes.length === 0 ? ['6', '7', '8'] : requestedSizes
    const images = normalizeImages(product.images, product.image?.trim() || '/placeholder.svg')

    if (typeof id !== 'number' || !Number.isInteger(id) || !name || !category || !description || !validSizes(sizes)) {
      return NextResponse.json(
        { error: 'Product ID, name, category, description, and up to 20 valid size options are required.' },
        { status: 400 },
      )
    }

    await updateProduct(id, {
      name,
      category,
      price: typeof product.price === 'number' && Number.isFinite(product.price) ? product.price : 0,
      description,
      image: images[0],
      images,
      sizes,
      isBestSeller: product.isBestSeller === true,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Unable to update product.' }, { status: 500 })
  }
}