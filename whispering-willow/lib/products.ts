export type Product = {
  id?: number
  created_at?: string
  name: string
  category: string
  categories?: string[]
  price: number
  discountedPrice?: number | null
  description: string
  image: string
  images?: string[]
  sizes?: string[]
  colors?: string[]
  inventory?: Record<string, number>
  isBestSeller?: boolean
  isActive?: boolean
}

export function getProductCategories(product: Pick<Product, 'category' | 'categories'>) {
  const categories = product.categories?.length ? product.categories : [product.category]
  return Array.from(new Map(categories
    .map((category) => category.trim())
    .filter(Boolean)
    .map((category) => [category.toLowerCase(), category])).values())
}

export const DEFAULT_INVENTORY_KEY = '__default__'

export function getInventoryKey(size?: string, color?: string) {
  const sizeKey = size || DEFAULT_INVENTORY_KEY
  return color ? `${sizeKey}::color::${color}` : sizeKey
}

export function getProductInventoryKeys(product: Pick<Product, 'sizes' | 'colors'>) {
  const sizes = product.sizes?.length ? product.sizes : [undefined]
  const colors = product.colors?.length ? product.colors : [undefined]
  return sizes.flatMap((size) => colors.map((color) => getInventoryKey(size, color)))
}

export function isProductOutOfStock(product: Product) {
  if (!product.inventory) return false
  const stockKeys = getProductInventoryKeys(product)
  return stockKeys.every((key) => (product.inventory?.[key] ?? 0) <= 0)
}

export const PRODUCT_CATEGORIES = ['Bangles', 'Bracelets', 'Earrings', 'Necklaces', 'Rings', 'Anklets', 'Accessories'] as const

export const CATEGORY_DISPLAY_IMAGES: Partial<Record<(typeof PRODUCT_CATEGORIES)[number], string>> = {
  Bangles: '/images/categories/bangles.png',
  Bracelets: '/images/categories/bracelets.png',
  Earrings: '/images/categories/earrings.png',
  Necklaces: '/images/categories/necklaces.png',
}

export const products: Product[] = [
  {
    name: 'Gem Bracelet',
    category: 'Bracelets',
    price: 9500,
    description: 'A luminous statement bracelet with faceted gemstone detail and a graceful gold finish.',
    image: '/images/Gem Bracelet.jpg',
  },
  {
    name: 'Tropical Bracelet',
    category: 'Bracelets',
    price: 8800,
    description: 'Vivid tropical inspired detailing that brings warmth, movement, and color to everyday styling.',
    image: '/images/tropical bracelet.jpg',
  },
  {
    name: 'Clam Bracelet',
    category: 'Bracelets',
    price: 8200,
    description: 'A sculptural shell-inspired bracelet with a clean, polished finish and a soft beachy glow.',
    image: '/images/Clam bracelet.jpg',
  },
  {
    name: 'Diamond Bracelet',
    category: 'Bracelets',
    price: 9800,
    description: 'Radiant diamond-inspired sparkle meets a refined silhouette for elevated everyday wear.',
    image: '/images/Diamond bracelet.jpg',
  },
  {
    name: 'Tiny Gemstone Bracelet',
    category: 'Bracelets',
    price: 7900,
    description: 'A delicate stack of tiny gemstone details designed for subtle shimmer and effortless charm.',
    image: '/images/Tiny gemstone bracelet.jpg',
  },
  {
    name: 'Opal Stone Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 10200,
    description: 'A soft opal-inspired ring with a delicate silhouette and shimmering iridescent glow.',
    image: '/images/Opal stone ring.jpg',
  },
  {
    name: 'Sun Halo Crystal Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 11000,
    description: 'Radiant crystal accents and warm metallic tones shaped into a celestial halo ring.',
    image: '/images/Sun Halo crystal ring.jpg',
  },
  {
    name: 'Sun Halo Lagoon Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 10800,
    description: 'A lagoon-inspired ring with layered shine and an airy, beachy elegance.',
    image: '/images/Sun Halo lagoon ring.jpg',
  },
  {
    name: 'North Star Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 9900,
    description: 'A minimalist celestial ring designed to feel both elevated and quietly bold.',
    image: '/images/North star ring.jpg',
  },
  {
    name: 'Pantheress Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 12400,
    description: 'Statement-making form with a sleek profile and rich jewel-toned energy.',
    image: '/images/Pantheress ring.jpg',
  },
  {
    name: 'Nautilus Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 11600,
    description: 'A sculptural shell-inspired ring with graceful curves and refined texture.',
    image: '/images/Nautilus ring.jpg',
  },
  {
    name: 'The Coral Reef Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 12800,
    description: 'A coral-inspired statement ring with layered sparkle and natural ocean character.',
    image: '/images/The coral reef ring.jpg',
  },
  {
    name: 'Star and Shell Ring',
    category: 'Rings',
    sizes: ['6', '7', '8'],
    price: 10600,
    description: 'A beach-loved silhouette blending star detail and shell-inspired curves.',
    image: '/images/Star and shell ring.jpg',
  },
  {
    name: 'Heart Earring',
    category: 'Earrings',
    price: 7600,
    description: 'A sweet, sculptural heart earring with polished shine and romantic movement.',
    image: '/images/heart earing.jpg',
  },
  {
    name: 'Pearl Wine Earring',
    category: 'Earrings',
    price: 8300,
    description: 'Soft pearl tones and wine-inspired warmth elevate this elegant everyday pair.',
    image: '/images/pearl wine earing.jpg',
  },
]

export const collections = [
  { name: 'Bracelets', image: '/images/Gem Bracelet.jpg' },
  { name: 'Rings', image: '/images/Opal stone ring.jpg' },
  { name: 'Earrings', image: '/images/heart earing.jpg' },
]

export const INSTAGRAM_HANDLE = 'whisperingwillow.pk'
export const INSTAGRAM_URL = 'https://instagram.com/whisperingwillow.pk'

export function formatPrice(price: number) {
  return `PKR ${price.toLocaleString('en-PK')}`
}

export function getProductPrice(product: Product) {
  return product.discountedPrice ?? product.price
}

export function slugifyProductName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
