import Image from 'next/image'
import { AtSign, Mail, MessageCircle } from 'lucide-react'
import { INSTAGRAM_URL } from '@/lib/products'
import { CONTACT_EMAIL, WHATSAPP_URL } from '@/lib/contact-details'
import { brandCopy } from '@/lib/brand-copy'

export function Story() {
  return (
    <section id="story" className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <span className="text-xs uppercase tracking-[0.25em] text-primary">Our story</span>
          <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight text-balance text-foreground md:text-5xl">
            Jewellery that whispers your story, and never fades.
          </h1>
          <div className="mt-6 space-y-5 text-lg leading-relaxed text-foreground/80 text-pretty">
            <p>
              {brandCopy('Whispering Willow started with a frustration we think every girl knows.')}
            </p>
            <p>
              Beautiful jewellery that tarnished within a week.
            </p>
            <p>
              We wanted pieces we could actually live in. Wear to work, to a
              dawat, in the rain, with water, every single day, without worrying
              if it will fade.
            </p>
            <p>
              When we found 316L stainless steel with 18k gold plating,
              everything changed. It stayed bright. It felt light. It was
              skin-friendly and made for everyday wear.
            </p>
            <p>
              So we started curating pieces we would wear ourselves. Minimal.
              Timeless. Made to last.
            </p>
            <p>
              This is not just jewellery. It&apos;s the pieces that stay with you
              through your everyday stories.
            </p>
          </div>
        </div>

        <div className="relative aspect-4/5 overflow-hidden rounded-[2rem] border border-border/70 shadow-lg shadow-secondary/20">
          <Image
            src="/story-flatlay.png"
            alt="Flat lay of assorted gold Whispering Willow jewelry on cream silk"
            fill
            sizes="(max-width: 768px) 100vw, 45vw"
            className="object-cover"
          />
        </div>
      </div>

      <section className="mt-16 bg-secondary/30 px-6 py-12 text-center md:mt-24 md:px-10 md:py-16">
        <p className="text-xs uppercase tracking-[0.3em] text-primary">A little help?</p>
        <h2 className="mt-6 font-serif text-4xl leading-tight tracking-tight text-foreground text-balance md:text-5xl">
          We&apos;re just a message away.
        </h2>
        <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-foreground/80 text-pretty md:text-xl">
          Reach out and we&apos;ll help you find the right piece for your everyday collection.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-56 items-center justify-center gap-3 bg-[#a8b7a1] px-6 py-5 text-xs uppercase tracking-[0.2em] text-[#1f2a25] transition-colors hover:bg-[#90a18b]">
            <AtSign className="h-4 w-4" />
            Instagram
          </a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-56 items-center justify-center gap-3 bg-[#a8b7a1] px-6 py-5 text-xs uppercase tracking-[0.2em] text-[#1f2a25] transition-colors hover:bg-[#90a18b]">
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-w-56 items-center justify-center gap-3 bg-[#a8b7a1] px-6 py-5 text-xs uppercase tracking-[0.2em] text-[#1f2a25] transition-colors hover:bg-[#90a18b]">
            <Mail className="h-4 w-4" />
            Email us
          </a>
        </div>
        <p className="mt-8 text-sm text-foreground/70">
          Need help with an order?{' '}
          <a href="/return-policy" className="font-medium text-foreground underline underline-offset-4">
            Read our exchange &amp; return policy.
          </a>
        </p>
      </section>
    </section>
  )
}
