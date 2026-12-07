'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, FileText, Info, LogOut, Menu, MessageCircle, PackageSearch, RotateCcw, Search, ShoppingBag, Star, UserRound, X } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { useCart } from '@/components/cart-provider'
import { CartDrawer } from '@/components/cart-drawer'
import { customerSupabase, getCustomerAuthHeaders } from '@/lib/customer-browser'
import { formatPrice, INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/products'
import { FORMATTED_CONTACT_PHONE, WHATSAPP_URL } from '@/lib/contact-details'
import type { StoreCategory } from '@/lib/categories'

const navigationLinks = [
  { label: 'Track Your Order', href: '/orders', Icon: PackageSearch },
  { label: 'Customer Reviews', href: '/#store-reviews-heading', Icon: Star },
  { label: 'About Us', href: '/our-story', Icon: Info },
  { label: 'FAQs', href: '/faq', Icon: FileText },
]

type SiteHeaderProps = {
  announcementBarEnabled: boolean
  announcementBarText: string
  freeShippingEnabled: boolean
  freeShippingThreshold: number
  giftPackagingEnabled: boolean
  categories: StoreCategory[]
}

export function SiteHeader({ announcementBarEnabled, announcementBarText, freeShippingEnabled, freeShippingThreshold, giftPackagingEnabled, categories }: SiteHeaderProps) {
  const [open, setOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const { itemCount } = useCart()
  const [customerEmail, setCustomerEmail] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    setSearch(new URLSearchParams(window.location.search).get('search') || '')
  }, [])

  useEffect(() => {
    getCustomerAuthHeaders().then((headers) => fetch('/api/auth/me', { headers })).then((response) => response.json()).then((result: { authenticated: boolean; email?: string }) => {
      setCustomerEmail(result.authenticated ? result.email || 'Account' : null)
    })
  }, [])

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setShopOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const signOut = async () => {
    await customerSupabase?.auth.signOut()
    await fetch('/api/auth/logout', { method: 'POST' })
    setCustomerEmail(null)
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
      {announcementBarEnabled ? (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-7xl flex-row items-center gap-3 px-3 py-2.5 text-sm tracking-wide sm:justify-between sm:gap-4 sm:px-6 sm:py-3">
            {announcementBarText.trim() ? (
              <div role="img" aria-label={announcementBarText.trim()} className="announcement-window relative h-5 min-w-0 flex-1 overflow-hidden sm:h-6">
                <span className="announcement-marquee absolute left-full top-1/2 inline-flex whitespace-nowrap font-medium">{announcementBarText.trim()}</span>
              </div>
            ) : (
            <div
              role="img"
              className="announcement-window relative h-5 min-w-0 flex-1 overflow-hidden sm:h-6"
              aria-label={`${freeShippingEnabled ? `Free delivery on orders over ${formatPrice(freeShippingThreshold)}` : 'Delivery available nationwide'}. Cash on Delivery available.`}
            >
              <span className="announcement-marquee absolute left-full top-1/2 inline-flex items-center gap-8 whitespace-nowrap font-medium">
                <span>{freeShippingEnabled ? `Free delivery on orders over ${formatPrice(freeShippingThreshold)}` : 'Delivery available nationwide'}</span>
                <span>Cash on Delivery available</span>
              </span>
            </div>
            )}
            <div className="flex shrink-0 items-center justify-center gap-4 whitespace-nowrap">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${FORMATTED_CONTACT_PHONE}`} title={`WhatsApp ${FORMATTED_CONTACT_PHONE}`} className="inline-flex items-center justify-center transition-opacity hover:opacity-75">
                <svg viewBox="0 0 32 32" className="h-5 w-5 sm:h-6 sm:w-6" fill="currentColor" aria-hidden="true">
                  <path d="M16.04 2.67A13.25 13.25 0 0 0 4.68 22.75L2.9 29.24l6.64-1.74A13.26 13.26 0 1 0 16.04 2.67Zm0 24.1c-2.02 0-4-.54-5.73-1.56l-.41-.24-3.94 1.03 1.05-3.84-.27-.42a10.83 10.83 0 1 1 9.3 5.03Zm5.94-8.1c-.32-.16-1.9-.94-2.2-1.04-.3-.11-.52-.16-.73.16-.22.33-.84 1.04-1.03 1.25-.19.22-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62-.97-.87-1.63-1.94-1.82-2.27-.19-.32-.02-.5.14-.66.15-.14.33-.38.49-.57.16-.19.22-.32.33-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.76-1-2.42-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.87.4-.3.33-1.14 1.12-1.14 2.71s1.17 3.14 1.33 3.36c.16.21 2.3 3.51 5.57 4.92.78.34 1.39.55 1.86.7.78.25 1.49.22 2.05.13.63-.1 1.9-.78 2.17-1.54.27-.75.27-1.4.19-1.54-.08-.13-.3-.21-.62-.37Z" />
                </svg>
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label={`Instagram @${INSTAGRAM_HANDLE}`} title={`Instagram @${INSTAGRAM_HANDLE}`} className="inline-flex items-center justify-center transition-opacity hover:opacity-75">
                <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      ) : null}
      <div className="relative mx-auto grid h-20 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-x-2 px-4 sm:h-24 md:px-6">
        <button
          type="button"
          onClick={() => {
            setOpen((value) => !value)
            setShopOpen(false)
            setSearchOpen(false)
          }}
          className="col-start-1 justify-self-start text-foreground"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

        <BrandLogo className="col-start-2" />

        <div className="col-start-3 flex items-center justify-self-end gap-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((value) => !value)
              setOpen(false)
              setShopOpen(false)
            }}
            className="p-2 text-foreground transition-colors hover:text-primary"
            aria-label={searchOpen ? 'Close product search' : 'Search products'}
            aria-expanded={searchOpen}
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative p-2 text-foreground transition-colors hover:text-primary"
            aria-label={`Open cart (${itemCount} items)`}
          >
            <ShoppingBag className="h-6 w-6" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] text-primary-foreground">
                {itemCount}
              </span>
            )}
          </button>
        </div>
        {searchOpen ? (
          <form action="/#shop" method="get" role="search" className="absolute right-4 top-full z-20 flex w-[min(20rem,calc(100vw-2rem))] items-center rounded-md border border-border bg-background px-3 shadow-lg md:right-6">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="header-product-search" className="sr-only">Search products</label>
            <input
              id="header-product-search"
              type="search"
              name="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              autoFocus
              className="w-full min-w-0 bg-transparent py-3 pl-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </form>
        ) : null}
      </div>

      {open && (
        <>
          <button
            type="button"
            className="absolute left-0 top-full z-40 h-[100dvh] w-full cursor-default bg-foreground/30"
            aria-label="Close menu"
            onClick={() => { setOpen(false); setShopOpen(false) }}
          />
          <nav aria-label="Main navigation" className="absolute left-0 top-full z-50 max-h-[calc(100dvh-7rem)] w-[min(390px,90vw)] overflow-y-auto border-r border-border/60 bg-background px-5 py-5 shadow-xl">
            <div className="border-b border-border/70 pb-5">
              <button
                type="button"
                onClick={() => setShopOpen((value) => !value)}
                aria-expanded={shopOpen}
                aria-controls="header-shop-categories"
                className="flex w-full items-center justify-between py-2 text-left text-base font-medium text-foreground"
              >
                Shop by category
                <ChevronDown className={`h-4 w-4 transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
              </button>
              {shopOpen ? (
                <ul id="header-shop-categories" className="mt-2 space-y-1 pl-2">
                  <li>
                    <a href="/#shop" onClick={() => { setOpen(false); setShopOpen(false) }} className="block py-2 text-sm text-muted-foreground hover:text-foreground">
                      All products
                    </a>
                  </li>
                  {categories.map((category) => (
                    <li key={category.name}>
                      <a
                        href={`/?category=${encodeURIComponent(category.name)}#shop`}
                        onClick={() => { setOpen(false); setShopOpen(false) }}
                        className="block py-2 text-sm text-muted-foreground hover:text-foreground"
                      >
                        {category.name}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <ul className="divide-y divide-border/70 border-b border-border/70 py-2">
              {giftPackagingEnabled ? (
                <li className="py-3.5 text-sm text-foreground">Gift Packaging</li>
              ) : null}
              {navigationLinks.map(({ label, href, Icon }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={() => { setOpen(false); setShopOpen(false) }}
                    className="flex items-center gap-4 py-3.5 text-sm text-foreground"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>

            <section className="border-b border-border/70 py-5">
              <h2 className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Here to help</h2>
              <ul className="mt-2">
                <li>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 py-3 text-sm text-foreground">
                    <MessageCircle className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    Contact
                  </a>
                </li>
                <li>
                  <a href="/return-policy" onClick={() => setOpen(false)} className="flex items-center gap-4 py-3 text-sm text-foreground">
                    <RotateCcw className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    Refund, Return &amp; Exchange
                  </a>
                </li>
              </ul>
            </section>

            <section className="py-5">
              <h2 className="text-lg text-foreground">My Account</h2>
              {customerEmail ? (
                <div className="mt-4 grid gap-3">
                  <p className="truncate text-sm text-muted-foreground">{customerEmail}</p>
                  <a href="/orders" onClick={() => setOpen(false)} className="border border-border px-4 py-3 text-center text-sm text-foreground">
                    My orders
                  </a>
                  <button type="button" onClick={() => void signOut()} className="flex items-center justify-center gap-2 border border-border px-4 py-3 text-sm text-foreground">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : (
                <a href="/login" onClick={() => setOpen(false)} className="mt-4 block rounded-full bg-primary px-4 py-3 text-center text-sm text-primary-foreground transition-opacity hover:opacity-90">
                  Log in
                </a>
              )}
            </section>
          </nav>
        </>
      )}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  )
}
