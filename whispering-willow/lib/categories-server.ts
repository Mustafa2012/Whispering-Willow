import { DEFAULT_STORE_CATEGORIES, type StoreCategory } from '@/lib/categories'

const supabaseUrl = process.env.SUPABASE_URL
  ?.replace(/\/+$/, '')
  .replace(/\/rest\/v1$/, '')
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export function isCategoryDatabaseConfigured() {
  return Boolean(supabaseUrl && serviceRoleKey)
}

export async function getCategories(): Promise<StoreCategory[]> {
  if (!isCategoryDatabaseConfigured()) {
    return DEFAULT_STORE_CATEGORIES
  }

  let response: Response
  try {
    response = await fetch(
      `${supabaseUrl}/rest/v1/store_categories?select=name,display_image&order=name.asc`,
      {
        headers: {
          apikey: serviceRoleKey!,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        cache: 'no-store',
      },
    )
  } catch (error) {
    console.error('Unable to reach the categories database:', error)
    return DEFAULT_STORE_CATEGORIES
  }

  if (!response.ok) {
    console.error(`Unable to load categories from Supabase (status ${response.status}); using the local categories.`)
    return DEFAULT_STORE_CATEGORIES
  }

  return (await response.json() as Array<{ name: string; display_image: string }>).map((category) => ({
    name: category.name,
    image: category.display_image,
  }))
}

export function categoryDatabaseHeaders() {
  if (!isCategoryDatabaseConfigured()) {
    throw new Error('Category database is not configured.')
  }

  return {
    apikey: serviceRoleKey!,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  }
}

export function categoryTableUrl() {
  if (!supabaseUrl) {
    throw new Error('Category database is not configured.')
  }

  return `${supabaseUrl}/rest/v1/store_categories`
}

export function categoryRpcUrl() {
  if (!supabaseUrl) {
    throw new Error('Category database is not configured.')
  }

  return `${supabaseUrl}/rest/v1/rpc/update_store_category`
}

export function removeCategoryRpcUrl() {
  if (!supabaseUrl) {
    throw new Error('Category database is not configured.')
  }

  return `${supabaseUrl}/rest/v1/rpc/remove_store_category`
}
