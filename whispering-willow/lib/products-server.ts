import { unstable_noStore as noStore } from 'next/cache'
import { products as defaultProducts, type Product } from '@/lib/products'

const supabaseUrl = process.env.SUPABASE_URL
  ?.replace(/\/+$/, '')
  .replace(/\/rest\/v1$/, '')
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export function isProductDatabaseConfigured() {
  return Boolean(supabaseUrl && supabaseServiceRoleKey)
}

export async function getProducts(): Promise<Product[]> {
  noStore()

  if (!isProductDatabaseConfigured()) {
    return defaultProducts
  }

  const headers = {
    apikey: supabaseServiceRoleKey!,
    Authorization: `Bearer ${supabaseServiceRoleKey}`,
  }
  let hasSizesColumn = true
  let hasImagesColumn = true
  const fetchProducts = () => {
    const columns = ['id', 'name', 'category', 'price', 'description', 'image', 'is_active', 'created_at']
    if (hasImagesColumn) columns.push('images')
    if (hasSizesColumn) columns.push('sizes')
    return fetch(`${supabaseUrl}/rest/v1/products?select=${columns.join(',')}&order=created_at.desc`, {
      headers,
      cache: 'no-store',
    })
  }

  let response = await fetchProducts()
  while (!response.ok && (response.status === 400 || response.status === 404)) {
    const errorBody = await response.text()
    const missingSizes: boolean = hasSizesColumn && /\bsizes\b/i.test(errorBody)
    const missingImages: boolean = hasImagesColumn && /\bimages\b/i.test(errorBody)
    if (!missingSizes && !missingImages) {
      if (/does not exist|relation .*products|not found/i.test(errorBody)) {
        return defaultProducts
      }
      throw new Error(`Supabase products request failed with status ${response.status}.`)
    }
    hasSizesColumn = hasSizesColumn && !missingSizes
    hasImagesColumn = hasImagesColumn && !missingImages
    response = await fetchProducts()
  }

  if (!response.ok) throw new Error(`Supabase products request failed with status ${response.status}.`)

  const normalizeRows = (rows: Array<Product & { is_active?: boolean }>): Product[] =>
    rows.map(({ is_active, ...product }) => {
      const images = hasImagesColumn && product.images?.length ? product.images : [product.image || '/placeholder.svg']
      return {
        ...product,
        image: images[0],
        images,
        sizes: hasSizesColumn && product.sizes?.length ? product.sizes : product.category === 'Rings' ? ['6', '7', '8'] : [],
        isActive: is_active ?? true,
      }
    })

  const storedProducts = normalizeRows(await response.json() as Array<Product & { is_active?: boolean }>)

  // Only seed a brand-new, empty catalog. Re-seeding any "missing" default on
  // every request would bring back products that were deleted or renamed on purpose.
  if (storedProducts.length > 0) {
    return storedProducts
  }

  const seedRows = defaultProducts.map(({ name, category, price, description, image, images, sizes }) => ({
    name,
    category,
    price,
    description,
    image,
    ...(hasImagesColumn ? { images: images?.length ? images : [image] } : {}),
    ...(hasSizesColumn ? { sizes: sizes ?? [] } : {}),
  }))

  const seedResponse = await fetch(`${supabaseUrl}/rest/v1/products`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(seedRows),
  })

  if (!seedResponse.ok) {
    const detail = await seedResponse.text().catch(() => '')
    throw new Error(`Unable to seed the existing product catalog (status ${seedResponse.status}): ${detail}`)
  }

  return normalizeRows(await seedResponse.json() as Array<Product & { is_active?: boolean }>)
}

export async function createProduct(product: Product) {
  if (!isProductDatabaseConfigured()) {
    throw new Error('Product database is not configured.')
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/products`, {
    method: 'POST',
    headers: {
      apikey: supabaseServiceRoleKey!,
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(product),
  })

  if (!response.ok) {
    throw new Error('Unable to save product to Supabase.')
  }
}

export async function deleteProduct(id: number) {
  if (!isProductDatabaseConfigured()) {
    throw new Error('Product database is not configured.')
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${id}`, {
    method: 'DELETE',
    headers: {
      apikey: supabaseServiceRoleKey!,
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
    },
  })

  if (!response.ok) {
    throw new Error('Unable to delete product from Supabase.')
  }
}

export async function updateProduct(id: number, product: Product) {
  if (!isProductDatabaseConfigured()) {
    throw new Error('Product database is not configured.')
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${id}`, {
    method: 'PATCH',
    headers: {
      apikey: supabaseServiceRoleKey!,
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(product),
  })

  if (!response.ok) {
    throw new Error('Unable to update product in Supabase.')
  }
}
