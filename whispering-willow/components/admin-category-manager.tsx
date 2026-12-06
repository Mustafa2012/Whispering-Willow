'use client'

import { useEffect, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import type { StoreCategory } from '@/lib/categories'
import { getProductCategories, type Product } from '@/lib/products'

type AdminCategoryManagerProps = {
  categories: StoreCategory[]
  products: Product[]
  onCategoriesChange: (categories: StoreCategory[], oldName?: string, newName?: string) => void
  password: string
}

type CategoryDraft = StoreCategory & { originalName: string }

export function AdminCategoryManager({
  categories,
  products,
  onCategoriesChange,
  password,
}: AdminCategoryManagerProps) {
  const [drafts, setDrafts] = useState<CategoryDraft[]>(categories.map((category) => ({
    ...category,
    originalName: category.name,
  })))
  const [newCategory, setNewCategory] = useState<StoreCategory>({ name: '', image: '' })
  const [uploading, setUploading] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [selectedDestinations, setSelectedDestinations] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    setDrafts(categories.map((category) => ({
      ...category,
      originalName: category.name,
    })))
  }, [categories])

  const uploadImage = async (file: File, key: string) => {
    if (!file.type.startsWith('image/')) {
      setMessage('Please choose an image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Images must be 5 MB or smaller.')
      return
    }

    setUploading(key)
    setMessage('')
    try {
      const body = new FormData()
      body.append('file', file)
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'x-admin-password': password },
        body,
      })
      const result = await response.json() as { url?: string; error?: string }
      if (!response.ok || !result.url) {
        throw new Error(result.error || 'Unable to upload category image.')
      }
      const imageUrl = result.url

      if (key === 'new') {
        setNewCategory((current) => ({ ...current, image: imageUrl }))
      } else {
        setDrafts((current) => current.map((category) =>
          category.originalName === key ? { ...category, image: imageUrl } : category,
        ))
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload category image.')
    } finally {
      setUploading(null)
    }
  }

  const saveCategory = async (oldName: string, category: StoreCategory) => {
    setSaving(oldName)
    setMessage('')
    try {
      const response = await fetch('/api/categories', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ oldName, name: category.name, image: category.image }),
      })
      const result = await response.json() as StoreCategory & { error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to update category.')

      const updated = categories.map((item) => item.name === oldName ? result : item)
      onCategoriesChange(updated, oldName, result.name)
      setMessage('Category updated.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update category.')
    } finally {
      setSaving(null)
    }
  }

  const addCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving('new')
    setMessage('')
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify(newCategory),
      })
      const result = await response.json() as StoreCategory & { error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to add category.')

      onCategoriesChange([...categories, result].sort((left, right) => left.name.localeCompare(right.name)))
      setNewCategory({ name: '', image: '' })
      setMessage('Category added.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to add category.')
    } finally {
      setSaving(null)
    }
  }

  const removeCategory = async (category: StoreCategory, productCount: number, destination: string) => {
    const reassignTo = productCount > 0 ? destination : null
    if (productCount > 0 && !reassignTo) {
      setMessage('Add another category before removing this one because it has products.')
      return
    }

    const confirmation = productCount > 0
      ? `Remove "${category.name}" and move its ${productCount} product${productCount === 1 ? '' : 's'} to "${reassignTo}"?`
      : `Remove the empty "${category.name}" category?`
    if (!window.confirm(confirmation)) return

    setRemoving(category.name)
    setMessage('')
    try {
      const response = await fetch('/api/categories', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ name: category.name, reassignTo }),
      })
      const result = await response.json() as { name?: string; reassignTo?: string | null; error?: string }
      if (!response.ok || !result.name) throw new Error(result.error || 'Unable to remove category.')

      onCategoriesChange(
        categories.filter((item) => item.name !== result.name),
        result.name,
        result.reassignTo || undefined,
      )
      setMessage(result.reassignTo
        ? `Category removed. Its products were moved to ${result.reassignTo}.`
        : 'Category removed.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to remove category.')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <section className="mb-10 rounded-2xl border border-border/70 bg-background p-5 sm:p-6">
      <div className="mb-5">
        <p className="text-xs uppercase tracking-[0.16em] text-primary">Storefront</p>
        <h2 className="mt-1 font-serif text-3xl text-foreground">Categories</h2>
        <p className="mt-1 text-sm text-muted-foreground">Change category names and display pictures, or add a new category.</p>
      </div>

      {message ? <p role="status" className="mb-4 text-sm text-primary">{message}</p> : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => {
          const draft = drafts.find((item) => item.originalName === category.name) || {
            ...category,
            originalName: category.name,
          }
          const categoryProducts = products.filter((product) =>
            getProductCategories(product).some((name) => name.toLowerCase() === category.name.toLowerCase()),
          )
          const productCount = categoryProducts.length
          const destinations = categories.filter((item) => item.name !== category.name)
          const selectedDestination = selectedDestinations[category.name] || destinations[0]?.name || ''
          const isBusy = saving === category.name || uploading === category.name || removing === category.name
          return (
            <div key={category.name} className="min-w-0 rounded-xl border border-border/70 bg-card p-3">
              <div className="flex min-w-0 gap-3">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  <img src={draft.image || '/placeholder.svg'} alt={`${draft.name} display`} className="h-full w-full object-cover" />
                  <label className="absolute inset-0 flex cursor-pointer items-end justify-center bg-black/35 pb-1 text-[10px] text-white">
                    {uploading === category.name ? 'Uploading' : 'Change image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={isBusy}
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) void uploadImage(file, category.name)
                        event.target.value = ''
                      }}
                    />
                  </label>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <label className="block text-xs text-muted-foreground">
                    Category name
                    <input
                      value={draft.name}
                      maxLength={80}
                      onChange={(event) => setDrafts((current) => current.map((item) =>
                        item.originalName === category.name ? { ...item, name: event.target.value } : item,
                      ))}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isBusy || !draft.name.trim() || !draft.image}
                    onClick={() => void saveCategory(category.name, { name: draft.name.trim(), image: draft.image })}
                    className="rounded-full bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving === category.name ? 'Saving...' : 'Save category'}
                  </button>
                </div>
              </div>
              <div className="mt-3 border-t border-border/70 pt-3">
                {productCount > 0 ? (
                  <label className="block text-xs text-muted-foreground">
                    Move {productCount} product{productCount === 1 ? '' : 's'} to
                    <select
                      value={selectedDestination}
                      disabled={isBusy || destinations.length === 0}
                      onChange={(event) => setSelectedDestinations((current) => ({
                        ...current,
                        [category.name]: event.target.value,
                      }))}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none"
                    >
                      {destinations.map((destination) => (
                        <option key={destination.name} value={destination.name}>{destination.name}</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="text-xs text-muted-foreground">No products in this category.</p>
                )}
                <button
                  type="button"
                  disabled={isBusy || (productCount > 0 && !selectedDestination)}
                  onClick={() => void removeCategory(category, productCount, selectedDestination)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-destructive/50 px-3 py-1.5 text-xs text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {removing === category.name ? 'Removing...' : 'Remove category'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <form onSubmit={addCategory} className="mt-5 grid gap-3 rounded-xl border border-dashed border-primary/50 bg-secondary/20 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="text-xs text-muted-foreground">
          New category name
          <input
            value={newCategory.name}
            maxLength={80}
            onChange={(event) => setNewCategory((current) => ({ ...current, name: event.target.value }))}
            placeholder="e.g. Necklaces"
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none"
          />
        </label>
        <label className="cursor-pointer rounded-full border border-border bg-background px-4 py-2 text-center text-sm text-foreground">
          {uploading === 'new' ? 'Uploading...' : newCategory.image ? 'Change image' : 'Choose image'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={saving === 'new' || uploading === 'new'}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void uploadImage(file, 'new')
              event.target.value = ''
            }}
          />
        </label>
        <button
          type="submit"
          disabled={saving === 'new' || uploading === 'new' || !newCategory.image}
          className="rounded-full bg-foreground px-5 py-2 text-sm text-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving === 'new' ? 'Adding...' : 'Add category'}
        </button>
        {newCategory.image ? (
          <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-border sm:col-span-3">
            <img src={newCategory.image} alt="New category display" className="h-full w-full object-cover" />
            <button type="button" onClick={() => setNewCategory((current) => ({ ...current, image: '' }))} aria-label="Remove new category image" className="absolute right-1 top-1 bg-background/90 p-1 text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </form>
      <p className="mt-3 text-xs text-muted-foreground">Images must be 5 MB or smaller.</p>
    </section>
  )
}
