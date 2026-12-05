import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  categoryDatabaseHeaders,
  categoryRpcUrl,
  categoryTableUrl,
  getCategories,
  isCategoryDatabaseConfigured,
  removeCategoryRpcUrl,
} from '@/lib/categories-server'

function validCategory(name: unknown, image: unknown) {
  return typeof name === 'string' &&
    name.trim().length > 0 &&
    name.trim().length <= 80 &&
    typeof image === 'string' &&
    image.trim().length > 0 &&
    image.trim().length <= 2048
}

function validCategoryBody(body: unknown): body is { name: string; image: string } {
  return Boolean(
    body &&
    typeof body === 'object' &&
    'name' in body &&
    'image' in body &&
    validCategory(body.name, body.image),
  )
}

function validCategoryUpdateBody(body: unknown): body is { oldName: string; name: string; image: string } {
  return Boolean(
    body &&
    typeof body === 'object' &&
    'oldName' in body &&
    'name' in body &&
    'image' in body &&
    typeof body.oldName === 'string' &&
    body.oldName.trim().length > 0 &&
    body.oldName.trim().length <= 80 &&
    validCategory(body.name, body.image),
  )
}

export async function GET() {
  try {
    return NextResponse.json(await getCategories(), {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load categories.'
    return NextResponse.json({ error: message }, { status: 503 })
  }
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }
  if (!isCategoryDatabaseConfigured()) {
    return NextResponse.json({ error: 'Category management is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Enter a category name and image.' }, { status: 400 })
  }

  if (!validCategoryBody(body)) {
    return NextResponse.json({ error: 'Enter a category name up to 80 characters and upload an image.' }, { status: 400 })
  }

  try {
    const response = await fetch(categoryTableUrl(), {
      method: 'POST',
      headers: {
        ...categoryDatabaseHeaders(),
        Prefer: 'return=representation',
      },
      body: JSON.stringify({ name: body.name.trim(), display_image: body.image.trim() }),
    })

    if (!response.ok) {
      const detail = await response.text()
      const duplicateName = response.status === 409 || /duplicate key|unique constraint/i.test(detail)
      return NextResponse.json(
        { error: duplicateName ? 'A category with this name already exists.' : 'Unable to add category. Ensure the latest Supabase migrations have been applied.' },
        { status: duplicateName ? 409 : 500 },
      )
    }

    return NextResponse.json({ name: body.name.trim(), image: body.image.trim() }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to add category.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }
  if (!isCategoryDatabaseConfigured()) {
    return NextResponse.json({ error: 'Category management is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Enter a category name and image.' }, { status: 400 })
  }

  if (!validCategoryUpdateBody(body)) {
    return NextResponse.json({ error: 'Enter a valid category name and image.' }, { status: 400 })
  }

  try {
    const response = await fetch(categoryRpcUrl(), {
      method: 'POST',
      headers: categoryDatabaseHeaders(),
      body: JSON.stringify({
        old_name: body.oldName.trim(),
        new_name: body.name.trim(),
        category_image: body.image.trim(),
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      const duplicateName = /already exists|duplicate key|CATEGORY_ALREADY_EXISTS/i.test(detail)
      return NextResponse.json(
        { error: duplicateName ? 'A category with this name already exists.' : 'Unable to update category. Ensure the latest Supabase migrations have been applied.' },
        { status: duplicateName ? 409 : 500 },
      )
    }

    return NextResponse.json({ name: body.name.trim(), image: body.image.trim() })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update category.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 })
  }
  if (!isCategoryDatabaseConfigured()) {
    return NextResponse.json({ error: 'Category management is not configured.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Choose a category to remove.' }, { status: 400 })
  }

  if (
    !body ||
    typeof body !== 'object' ||
    !('name' in body) ||
    typeof body.name !== 'string' ||
    body.name.trim().length === 0 ||
    body.name.trim().length > 80 ||
    ('reassignTo' in body && body.reassignTo !== null && typeof body.reassignTo !== 'string')
  ) {
    return NextResponse.json({ error: 'Choose a valid category to remove.' }, { status: 400 })
  }

  const reassignTo = 'reassignTo' in body && typeof body.reassignTo === 'string'
    ? body.reassignTo.trim()
    : null
  if (reassignTo && (reassignTo.length > 80 || reassignTo.toLowerCase() === body.name.trim().toLowerCase())) {
    return NextResponse.json({ error: 'Choose a different destination category.' }, { status: 400 })
  }

  try {
    const response = await fetch(removeCategoryRpcUrl(), {
      method: 'POST',
      headers: categoryDatabaseHeaders(),
      body: JSON.stringify({
        category_name: body.name.trim(),
        reassign_to: reassignTo,
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      if (/CATEGORY_HAS_PRODUCTS/i.test(detail)) {
        return NextResponse.json({ error: 'Move this category’s products to another category before removing it.' }, { status: 409 })
      }
      if (/CATEGORY_NOT_FOUND/i.test(detail)) {
        return NextResponse.json({ error: 'This category no longer exists.' }, { status: 404 })
      }
      if (/INVALID_DESTINATION_CATEGORY/i.test(detail)) {
        return NextResponse.json({ error: 'Choose an existing destination category.' }, { status: 400 })
      }
      return NextResponse.json(
        { error: 'Unable to remove category. Ensure the latest Supabase migrations have been applied.' },
        { status: 500 },
      )
    }

    return NextResponse.json({ name: body.name.trim(), reassignTo })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to remove category.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
