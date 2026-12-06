import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  createProduct,
  deleteProduct,
  getProducts,
  isProductDatabaseConfigured,
  setProductActive,
  updateProduct,
} from '@/lib/products-server'
import { DEFAULT_INVENTORY_KEY, getInventoryKey, type Product } from '@/lib/products'

function normalizeSizes(value: unknown) {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value
    .filter((size): size is string => typeof size === 'string')
    .map((size) => size.trim())
    .filter(Boolean)))
}

function normalizeCategories(value: unknown, fallback: unknown): string[] | null {
  const submitted = value === undefined ? [fallback] : value
  if (!Array.isArray(submitted)) return null

  const categories: string[] = []
  for (const option of submitted) {
    if (typeof option !== 'string') return null
    const category = option.trim()
    if (!category || category.length > 80) return null
    if (!categories.some((existing) => existing.toLowerCase() === category.toLowerCase())) categories.push(category)
  }
  return categories.length > 0 && categories.length <= 2 ? categories : null
}

function normalizeColors(value: unknown): string[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value)) return null

  const colors: string[] = []
  for (const option of value) {
    if (typeof option !== 'string') return null
    const color = option.trim()
    if (!color || color.length > 40) return null
    if (!colors.some((existing) => existing.toLowerCase() === color.toLowerCase())) colors.push(color)
  }
  return colors.length <= 20 ? colors : null
}

function validSizes(sizes: string[]) {
  return sizes.length <= 20 && sizes.every((size) => size.length <= 30)
}

function validProductPrices(price: unknown, discountedPrice: unknown): price is number {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return false
  return discountedPrice === undefined || discountedPrice === null || (
    typeof discountedPrice === 'number' &&
    Number.isFinite(discountedPrice) &&
    discountedPrice > 0 &&
    discountedPrice < price
  )
}

function normalizeImages(value: unknown, fallback: string) {
  if (!Array.isArray(value)) return [fallback]
  const images = value.filter((image): image is string => typeof image === 'string').map((image) => image.trim()).filter(Boolean)
  return images.length ? images : [fallback]
}

function normalizeInventory(value: unknown, sizes: string[], colors: string[]): Record<string, number> | null {
  const inventorySizes = sizes.length ? sizes : [undefined]
  const inventoryColors = colors.length ? colors : [undefined]
  const keys = inventorySizes.flatMap((size) => inventoryColors.map((color) => getInventoryKey(size, color)))
  if (value !== undefined && (!value || typeof value !== 'object' || Array.isArray(value))) return null
  const submitted = value as Record<string, unknown> | undefined
  const inventory: Record<string, number> = {}
  for (const key of keys) {
    const quantity = submitted && Object.prototype.hasOwnProperty.call(submitted, key) ? submitted[key] : 1
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647) return null
    inventory[key] = quantity
  }
  return inventory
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
    const categories = normalizeCategories(product.categories, product.category)
    const category = categories?.[0]
    const description = product.description?.trim()
    const requestedSizes = normalizeSizes(product.sizes)
    const sizes = categories?.some((item) => item.toLowerCase() === 'rings') && requestedSizes.length === 0 ? ['6', '7', '8'] : requestedSizes
    const colors = normalizeColors(product.colors)
    const images = normalizeImages(product.images, product.image?.trim() || '/placeholder.svg')
    const inventory = normalizeInventory(product.inventory, sizes, colors || [])
    if (product.isActive !== undefined && typeof product.isActive !== 'boolean') {
      return NextResponse.json({ error: 'Choose whether this product should be displayed.' }, { status: 400 })
    }

    if (!name || !categories || !category || !description || !validSizes(sizes) || !colors || !inventory || !validProductPrices(product.price, product.discountedPrice)) {
      return NextResponse.json(
        { error: 'Enter a name, one or two categories, description, valid prices, inventory quantities, and up to 20 valid size and color options. A discounted price must be greater than zero and lower than the original price.' },
        { status: 400 },
      )
    }

    await createProduct({
      name,
      category,
      categories,
      price: product.price,
      discountedPrice: product.discountedPrice ?? null,
      description,
      image: images[0],
      images,
      sizes,
      colors,
      inventory,
      isBestSeller: product.isBestSeller === true,
      isActive: product.isActive ?? true,
    })

    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save product.'
    return NextResponse.json({ error: message }, { status: 500 })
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

export async function PATCH(request: Request) {
  if (!isProductDatabaseConfigured()) {
    return NextResponse.json({ error: 'Product administration is not configured.' }, { status: 503 })
  }

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }

  try {
    const body = await request.json() as { id?: unknown; isActive?: unknown }
    if (typeof body.id !== 'number' || !Number.isInteger(body.id) || typeof body.isActive !== 'boolean') {
      return NextResponse.json({ error: 'Choose a valid product and visibility setting.' }, { status: 400 })
    }

    await setProductActive(body.id, body.isActive)
    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update product visibility.'
    return NextResponse.json({ error: message }, { status: 500 })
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
    const categories = normalizeCategories(product.categories, product.category)
    const category = categories?.[0]
    const description = product.description?.trim()
    const requestedSizes = normalizeSizes(product.sizes)
    const sizes = categories?.some((item) => item.toLowerCase() === 'rings') && requestedSizes.length === 0 ? ['6', '7', '8'] : requestedSizes
    const colors = normalizeColors(product.colors)
    const images = normalizeImages(product.images, product.image?.trim() || '/placeholder.svg')
    const inventory = product.inventory === undefined ? undefined : normalizeInventory(product.inventory, sizes, colors || [])
    if (product.isActive !== undefined && typeof product.isActive !== 'boolean') {
      return NextResponse.json({ error: 'Choose whether this product should be displayed.' }, { status: 400 })
    }

    if (typeof id !== 'number' || !Number.isInteger(id) || !name || !categories || !category || !description || !validSizes(sizes) || !colors || (product.inventory !== undefined && !inventory) || !validProductPrices(product.price, product.discountedPrice)) {
      return NextResponse.json(
        { error: 'Product ID, name, one or two categories, description, valid prices, inventory quantities, and up to 20 valid size and color options are required. A discounted price must be greater than zero and lower than the original price.' },
        { status: 400 },
      )
    }

    await updateProduct(id, {
      name,
      category,
      categories,
      price: product.price,
      discountedPrice: product.discountedPrice ?? null,
      description,
      image: images[0],
      images,
      sizes,
      colors,
      ...(inventory ? { inventory } : {}),
      isBestSeller: product.isBestSeller === true,
      ...(typeof product.isActive === 'boolean' ? { isActive: product.isActive } : {}),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update product.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}