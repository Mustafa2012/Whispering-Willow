'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import type { StaticImageData } from 'next/image'
import firstDesktop from '../images/Meta_AI_AQNc2rZKgQS_K11mEQtlih5B-WGF84iN0_iuALefwOGi3SHggU1X9-FMBSkWvF6mEmlPXoHMV-3kpg9xMD5jbRbs_20261201_194145.jpg'
import firstMobile from '../images/Meta_AI_AQORhtX10pux5GlWL2hYZyeyG-FEgJDhO-0x9Alo1l8-DuEh2Np24PjiIuETN0imh5oelBXLNl31eXa1VCKXtw-D_20261201_193123.jpg'
import secondDesktop from '../images/whispering-willow-banner-v3-hd.jpg'
import secondMobile from '../images/whispering-willow-banner-mobile-v2-hd.jpg'

const slides: Array<{
  desktop: StaticImageData
  mobile: StaticImageData
  alt: string
}> = [
  {
    desktop: firstDesktop,
    mobile: firstMobile,
    alt: 'Whispering Willow jewelry that whispers stories — shop now',
  },
  {
    desktop: secondDesktop,
    mobile: secondMobile,
    alt: 'For the girls building their dreams, juggling a hundred things, and living their everyday moments — shop now',
  },
]

export function BannerCarousel() {
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  const slide = slides[activeSlide]
  const aspectRatioClass = activeSlide === 0
    ? 'aspect-[1184/2096] sm:aspect-[2704/848]'
    : 'aspect-[2160/2782] sm:aspect-[5152/1616]'

  return (
    <section aria-label="Featured collections" aria-roledescription="carousel">
      <div className={`relative w-full overflow-hidden ${aspectRatioClass}`}>
        <div
          className="flex h-full transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {slides.map((item, index) => (
            <a
              key={item.alt}
              href="/#categories"
              aria-label={item.alt}
              aria-hidden={activeSlide !== index}
              tabIndex={activeSlide === index ? 0 : -1}
              className="relative h-full w-full flex-none"
            >
              <picture>
                <source media="(min-width: 640px)" srcSet={item.desktop.src} />
                <Image
                  src={item.mobile}
                  alt={item.alt}
                  fill
                  priority={index === 0}
                  sizes="100vw"
                  className="object-fill"
                />
              </picture>
            </a>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2 sm:bottom-4">
          {slides.map((item, index) => (
            <button
              key={item.alt}
              type="button"
              aria-label={`Show banner ${index + 1}`}
              aria-current={activeSlide === index ? 'true' : undefined}
              onClick={() => setActiveSlide(index)}
              className={`h-2.5 w-2.5 rounded-full border border-foreground/50 transition-colors ${activeSlide === index ? 'bg-primary' : 'bg-background/70'}`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
