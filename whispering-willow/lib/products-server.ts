import { unstable_noStore as noStore } from 'next/cache'
import { DEFAULT_INVENTORY_KEY, getProductCategories, products as defaultProducts, type Product } from '@/lib/products'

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
  let hasColorsColumn = true
  let hasCategoriesColumn = true
  let hasImagesColumn = true
  let hasBestSellerColumn = true
  let hasInventoryColumn = true
  let hasDiscountedPriceColumn = true
  const fetchProducts = () => {
    const columns = ['id', 'name', 'category', 'price', 'description', 'image', 'is_active', 'created_at']
    if (hasCategoriesColumn) columns.push('categories')
    if (hasDiscountedPriceColumn) columns.push('discounted_price')
    if (hasImagesColumn) columns.push('images')
    if (hasSizesColumn) columns.push('sizes')
    if (hasColorsColumn) columns.push('colors')
    if (hasBestSellerColumn) columns.push('is_best_seller')
    if (hasInventoryColumn) columns.push('inventory')
    return fetch(`${supabaseUrl}/rest/v1/products?select=${columns.join(',')}&order=created_at.desc`, {
      headers,
      cache: 'no-store',
    })
  }

  let response: Response
  try {
    response = await fetchProducts()
  } catch (error) {
    console.error('Unable to reach the products database:', error)
    return defaultProducts
  }
  while (!response.ok && (response.status === 400 || response.status === 404)) {
    const errorBody = await response.text()
    const missingSizes: boolean = hasSizesColumn && /\bsizes\b/i.test(errorBody)
    const missingColors: boolean = hasColorsColumn && /\bcolors\b/i.test(errorBody)
    const missingCategories: boolean = hasCategoriesColumn && /\bcategories\b/i.test(errorBody)
    const missingImages: boolean = hasImagesColumn && /\bimages\b/i.test(errorBody)
    const missingBestSeller: boolean = hasBestSellerColumn && /\bis_best_seller\b/i.test(errorBody)
    const missingInventory: boolean = hasInventoryColumn && /\binventory\b/i.test(errorBody)
    const missingDiscountedPrice: boolean = hasDiscountedPriceColumn && /\bdiscounted_price\b/i.test(errorBody)
    if (!missingSizes && !missingColors && !missingCategories && !missingImages && !missingBestSeller && !missingInventory && !missingDiscountedPrice) {
      if (/does not exist|relation .*products|not found/i.test(errorBody)) {
        return defaultProducts
      }
      throw new Error(`Supabase products request failed with status ${response.status}.`)
    }
    hasSizesColumn = hasSizesColumn && !missingSizes
    hasColorsColumn = hasColorsColumn && !missingColors
    hasCategoriesColumn = hasCategoriesColumn && !missingCategories
    hasImagesColumn = hasImagesColumn && !missingImages
    hasBestSellerColumn = hasBestSellerColumn && !missingBestSeller
    hasInventoryColumn = hasInventoryColumn && !missingInventory
    hasDiscountedPriceColumn = hasDiscountedPriceColumn && !missingDiscountedPrice
    response = await fetchProducts()
  }

  if (!response.ok) {
    console.error(`Unable to load products from Supabase (status ${response.status}); using the local catalog.`)
    return defaultProducts
  }

  type ProductRow = Product & { is_active?: boolean; is_best_seller?: boolean; discounted_price?: number | null }
  const normalizeRows = (rows: ProductRow[]): Product[] =>
    rows.map(({ is_active, is_best_seller, discounted_price, ...product }) => {
      const images = hasImagesColumn && product.images?.length ? product.images : [product.image || '/placeholder.svg']
      return {
        ...product,
        categories: hasCategoriesColumn && product.categories?.length ? product.categories : [product.category],
        discountedPrice: hasDiscountedPriceColumn ? discounted_price ?? null : null,
        image: images[0],
        images,
        sizes: hasSizesColumn && product.sizes?.length ? product.sizes : getProductCategories(product).some((category) => category.toLowerCase() === 'rings') ? ['6', '7', '8'] : [],
        colors: hasColorsColumn ? product.colors ?? [] : [],
        isBestSeller: hasBestSellerColumn ? is_best_seller ?? false : false,
        isActive: is_active ?? true,
      }
    })

  const storedProducts = normalizeRows(await response.json() as ProductRow[])

  // Only seed a brand-new, empty catalog. Re-seeding any "missing" default on
  // every request would bring back products that were deleted or renamed on purpose.
  if (storedProducts.length > 0) {
    return storedProducts
  }

  const seedRows = defaultProducts.map(({ name, category, price, description, image, images, sizes, colors }) => ({
    name,
    category,
    ...(hasCategoriesColumn ? { categories: [category] } : {}),
    price,
    description,
    image,
    ...(hasImagesColumn ? { images: images?.length ? images : [image] } : {}),
    ...(hasSizesColumn ? { sizes: sizes ?? [] } : {}),
    ...(hasColorsColumn ? { colors: colors ?? [] } : {}),
    ...(hasBestSellerColumn ? { is_best_seller: false } : {}),
    ...(hasInventoryColumn ? {
      inventory: Object.fromEntries((sizes?.length ? sizes : [DEFAULT_INVENTORY_KEY]).map((key) => [key, 1])),
    } : {}),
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

  return normalizeRows(await seedResponse.json() as ProductRow[])
}

function toProductRow(product: Product) {
  const { isActive, isBestSeller, discountedPrice, ...fields } = product
  return {
    ...fields,
    ...(isActive === undefined ? {} : { is_active: isActive }),
    discounted_price: discountedPrice ?? null,
    is_best_seller: isBestSeller ?? false,
  }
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
    body: JSON.stringify(toProductRow(product)),
  })

  if (!response.ok) {
    throw new Error('Unable to save product to Supabase. Ensure the latest product category migration has been applied.')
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
    body: JSON.stringify(toProductRow(product)),
  })

  if (!response.ok) {
    throw new Error('Unable to update product in Supabase. Ensure the latest product category migration has been applied.')
  }
}

export async function setProductActive(id: number, isActive: boolean) {
  if (!isProductDatabaseConfigured()) {
    throw new Error('Product database is not configured.')
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${id}`, {
    method: 'PATCH',
    headers: {
      apikey: supabaseServiceRoleKey!,
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ is_active: isActive }),
  })

  if (!response.ok) {
    throw new Error('Unable to update product visibility in Supabase.')
  }
  const updatedProducts = await response.json() as Array<{ id: number }>
  if (!updatedProducts.some((product) => product.id === id)) {
    throw new Error('Product no longer exists.')
  }
}
