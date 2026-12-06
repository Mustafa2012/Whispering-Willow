'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, LogOut, Menu, Moon, Search, ShoppingBag, Sun, UserRound, X } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { useCart } from '@/components/cart-provider'
import { CartDrawer } from '@/components/cart-drawer'
import { customerSupabase, getCustomerAuthHeaders } from '@/lib/customer-browser'
import { formatPrice, INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/products'
import { FORMATTED_CONTACT_PHONE, WHATSAPP_URL } from '@/lib/contact-details'
import type { StoreCategory } from '@/lib/categories'

const links = [
  { label: 'Our Story', href: '/our-story' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Returns & exchanges', href: '/return-policy' },
  { label: 'My orders', href: '/orders' },
]

type SiteHeaderProps = {
  announcementBarEnabled: boolean
  freeShippingEnabled: boolean
  freeShippingThreshold: number
  giftPackagingEnabled: boolean
  categories: StoreCategory[]
}

export function SiteHeader({ announcementBarEnabled, freeShippingEnabled, freeShippingThreshold, giftPackagingEnabled, categories }: SiteHeaderProps) {
  const [open, setOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const { itemCount } = useCart()
  const [customerEmail, setCustomerEmail] = useState<string | null>(null)
  const [customerAvatar, setCustomerAvatar] = useState<string | null>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'))
    setSearch(new URLSearchParams(window.location.search).get('search') || '')
  }, [])

  const toggleDarkMode = () => {
    const nextDarkMode = !document.documentElement.classList.contains('dark')
    document.documentElement.classList.toggle('dark', nextDarkMode)
    localStorage.setItem('theme', nextDarkMode ? 'dark' : 'light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextDarkMode ? '#252b27' : '#f4f1ea')
    setDarkMode(nextDarkMode)
  }

  useEffect(() => {
    getCustomerAuthHeaders().then((headers) => fetch('/api/auth/me', { headers })).then((response) => response.json()).then((result: { authenticated: boolean; email?: string; avatarUrl?: string }) => {
      setCustomerEmail(result.authenticated ? result.email || 'Account' : null)
      setCustomerAvatar(result.authenticated ? result.avatarUrl || null : null)
    })
  }, [])

  const signOut = async () => {
    await customerSupabase?.auth.signOut()
    await fetch('/api/auth/logout', { method: 'POST' })
    setCustomerEmail(null)
    setCustomerAvatar(null)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
      {announcementBarEnabled ? (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-7xl flex-row items-center gap-3 px-3 py-2.5 text-sm tracking-wide sm:justify-between sm:gap-4 sm:px-6 sm:py-3">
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
      <div className="relative mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] grid-rows-[auto_auto] items-center gap-x-2 gap-y-1 px-4 py-3 md:grid-cols-[auto_minmax(0,1fr)_auto] md:grid-rows-1 md:gap-y-0 md:px-6">
        <button
          type="button"
          onClick={() => {
            setOpen((value) => !value)
            setShopOpen(false)
          }}
          className="col-start-1 row-start-2 justify-self-start text-foreground md:row-start-1"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

        <BrandLogo className="col-span-3 row-start-1 md:absolute md:left-1/2 md:top-1/2 md:col-span-1 md:row-start-auto md:-translate-x-1/2 md:-translate-y-1/2" />

        <div className="col-span-2 col-start-2 row-start-2 flex min-w-0 items-center justify-self-end gap-0.5 md:col-span-1 md:col-start-3 md:row-start-1 md:gap-2">
          <form action="/#shop" method="get" role="search" className="flex min-w-0 items-center rounded-full border border-border bg-background px-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="header-product-search" className="sr-only">Search products</label>
            <input
              id="header-product-search"
              type="search"
              name="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search"
              className="w-14 min-w-0 bg-transparent py-2 pl-1 text-xs text-foreground outline-none placeholder:text-muted-foreground sm:w-24 sm:text-sm md:w-36"
            />
          </form>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-1 text-muted-foreground transition-colors hover:text-foreground sm:p-2"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative p-1 text-foreground transition-colors hover:text-primary sm:p-2"
            aria-label={`Open cart (${itemCount} items)`}
          >
            <ShoppingBag className="h-6 w-6" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] text-primary-foreground">
                {itemCount}
              </span>
            )}
          </button>
          {customerEmail ? (
            <>
              <button
                type="button"
                onClick={() => void signOut()}
                className="p-1 text-muted-foreground transition-colors hover:text-foreground sm:p-2"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <a
                href="/orders"
                className="h-8 w-8 overflow-hidden rounded-full border border-gold/60 sm:h-9 sm:w-9"
                title={`View orders for ${customerEmail}`}
                aria-label={`View orders for ${customerEmail}`}
              >
                {customerAvatar ? (
                  <img src={customerAvatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-secondary text-xs text-foreground">
                    {customerEmail.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </a>
            </>
          ) : (
            <a
              href="/login"
              className="p-1 text-muted-foreground transition-colors hover:text-foreground sm:p-2"
              aria-label="Sign in"
              title="Sign in"
            >
              <UserRound className="h-5 w-5" />
            </a>
          )}
        </div>
      </div>

      {open && (
        <nav className="border-t border-border/60 bg-background px-6 py-4">
          <ul className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:justify-center md:gap-8">
            <li className="md:relative">
              <button
                type="button"
                onClick={() => setShopOpen((value) => !value)}
                aria-expanded={shopOpen}
                aria-controls="header-shop-categories"
                className="flex items-center gap-2 text-base tracking-wide text-muted-foreground"
              >
                Shop
                <ChevronDown className={`h-4 w-4 transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
              </button>
              {shopOpen ? (
                <ul id="header-shop-categories" className="mt-3 space-y-3 border-l border-border pl-4 md:absolute md:z-10 md:min-w-52 md:bg-background md:p-4 md:shadow-lg">
                  <li>
                    <a href="/#shop" onClick={() => { setOpen(false); setShopOpen(false) }} className="block text-sm text-muted-foreground hover:text-foreground">
                      All products
                    </a>
                  </li>
                  {categories.map((category) => (
                    <li key={category.name}>
                      <a
                        href={`/?category=${encodeURIComponent(category.name)}#shop`}
                        onClick={() => { setOpen(false); setShopOpen(false) }}
                        className="block text-sm text-muted-foreground hover:text-foreground"
                      >
                        {category.name}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
            {giftPackagingEnabled ? (
              <li className="text-base tracking-wide text-muted-foreground">Gift Packaging</li>
            ) : null}
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => { setOpen(false); setShopOpen(false) }}
                  className="block text-base tracking-wide text-muted-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  )
}
