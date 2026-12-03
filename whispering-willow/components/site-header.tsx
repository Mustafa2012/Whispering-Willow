'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { AtSign, LogOut, Menu, MessageCircle, Moon, ShoppingBag, Sun, UserRound, X } from 'lucide-react'
import { useCart } from '@/components/cart-provider'
import { CartDrawer } from '@/components/cart-drawer'
import { customerSupabase, getCustomerAuthHeaders } from '@/lib/customer-browser'
import { formatPrice, INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/products'
import { FORMATTED_CONTACT_PHONE, WHATSAPP_URL } from '@/lib/contact-details'

const links = [
  { label: 'Shop', href: '/#shop' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Returns & exchanges', href: '/return-policy' },
  { label: 'My orders', href: '/orders' },
]

type SiteHeaderProps = {
  announcementBarEnabled: boolean
  freeShippingEnabled: boolean
  freeShippingThreshold: number
}

export function SiteHeader({ announcementBarEnabled, freeShippingEnabled, freeShippingThreshold }: SiteHeaderProps) {
  const [open, setOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const { itemCount } = useCart()
  const [customerEmail, setCustomerEmail] = useState<string | null>(null)
  const [customerAvatar, setCustomerAvatar] = useState<string | null>(null)
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'))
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
        <div className="bg-foreground text-background">
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-3 py-1.5 text-[9px] tracking-wide sm:flex-row sm:justify-between sm:gap-4 sm:px-6 sm:text-[10px]">
            <div
              className="w-full overflow-hidden sm:min-w-0 sm:flex-1"
              aria-label={freeShippingEnabled ? `Free delivery on orders over ${formatPrice(freeShippingThreshold)}` : 'Delivery available nationwide'}
            >
              <div className="announcement-marquee flex w-max whitespace-nowrap">
                <span className="px-8">
                  {freeShippingEnabled ? `Free delivery on orders over ${formatPrice(freeShippingThreshold)}` : 'Delivery available nationwide'}
                </span>
                <span className="px-8" aria-hidden="true">
                  {freeShippingEnabled ? `Free delivery on orders over ${formatPrice(freeShippingThreshold)}` : 'Delivery available nationwide'}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap sm:gap-4">
              <span>Cash on Delivery</span>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${FORMATTED_CONTACT_PHONE}`} className="inline-flex items-center gap-1 hover:opacity-80">
                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                <span>{FORMATTED_CONTACT_PHONE}</span>
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label={`Instagram @${INSTAGRAM_HANDLE}`} className="inline-flex items-center gap-1 hover:opacity-80">
                <AtSign className="h-3 w-3" aria-hidden="true" />
                <span>{INSTAGRAM_HANDLE}</span>
              </a>
            </div>
          </div>
        </div>
      ) : null}
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="justify-self-start text-foreground"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

        <a href="/" className="flex h-[60px] w-[120px] items-center justify-self-center sm:h-[80px] sm:w-[160px]" aria-label="Whispering Willow home">
          <Image
            src="/whispering-willow-wordmark.png"
            alt="Whispering Willow"
            width={160}
            height={80}
            className="h-full w-full object-cover"
          />
        </a>

        <div className="flex items-center justify-self-end gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 text-muted-foreground transition-colors hover:text-foreground"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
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
          {customerEmail ? (
            <>
              <button
                type="button"
                onClick={() => void signOut()}
                className="p-2 text-muted-foreground transition-colors hover:text-foreground"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <a
                href="/orders"
                className="h-9 w-9 overflow-hidden rounded-full border border-gold/60"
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
              className="p-2 text-muted-foreground transition-colors hover:text-foreground"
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
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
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
