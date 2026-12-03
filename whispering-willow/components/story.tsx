import Image from 'next/image'

export function Story() {
  return (
    <section id="story" className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <span className="text-xs uppercase tracking-[0.25em] text-primary">Our story</span>
          <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight text-balance text-foreground md:text-5xl">
            Jewellery that whispers your story, and never fades.
          </h2>
          <div className="mt-6 space-y-5 text-lg leading-relaxed text-foreground/80 text-pretty">
            <p>
              Whispering Willow started with a frustration we think every girl
              knows.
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
    </section>
  )
}
