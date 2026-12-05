import { CATEGORY_DISPLAY_IMAGES, PRODUCT_CATEGORIES, products } from '@/lib/products'

export type StoreCategory = {
  name: string
  image: string
}

export const DEFAULT_STORE_CATEGORIES: StoreCategory[] = PRODUCT_CATEGORIES.map((name) => ({
  name,
  image: CATEGORY_DISPLAY_IMAGES[name] || products.find((product) => product.category === name)?.image || '/placeholder.svg',
}))
