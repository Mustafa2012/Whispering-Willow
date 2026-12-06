'use client'

import { ArrowLeft, ArrowRight, Star, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { isReviewVideo, type StoreReview } from '@/lib/reviews'

type StoreReviewsProps = {
  reviews: StoreReview[]
}

export function StoreReviews({ reviews }: StoreReviewsProps) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedImage) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedImage(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedImage])

  const scroll = (direction: -1 | 1) => {
    carouselRef.current?.scrollBy({
      left: direction * carouselRef.current.clientWidth * 0.8,
      behavior: 'smooth',
    })
  }

  return (
    <section aria-labelledby="store-reviews-heading" className="border-y border-border/70 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-primary">From our customers</p>
            <h2 id="store-reviews-heading" className="mt-2 font-serif text-3xl text-foreground md:text-4xl">Kind words</h2>
          </div>
          {reviews.length > 1 ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scroll(-1)}
                aria-label="Previous reviews"
                className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                aria-label="Next reviews"
                className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
        {reviews.length ? (
          <div
            ref={carouselRef}
            id="store-review-list"
            aria-label="Customer reviews"
            className="hide-scrollbar flex min-w-0 max-w-full snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain scroll-smooth"
          >
            {reviews.map((review) => (
              <article key={review.id} className="min-w-0 w-[88%] max-w-full shrink-0 snap-start border-l border-primary/60 pl-5 sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]">
                <div className="flex gap-1 text-primary" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} aria-hidden="true" className={`h-4 w-4 ${index < review.rating ? 'fill-current' : ''}`} />
                  ))}
                </div>
                <p className="mt-3 break-words whitespace-pre-line text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">&ldquo;{review.review_text}&rdquo;</p>
                {review.images?.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {review.images.map((image) => isReviewVideo(image) ? (
                      <video key={image} src={image} controls preload="metadata" aria-label={`Video shared by ${review.reviewer_name}`} className="h-24 max-w-full border border-border object-cover sm:h-28 sm:max-w-40" />
                    ) : (
                      <button
                        key={image}
                        type="button"
                        onClick={() => setSelectedImage(image)}
                        aria-label={`View photo shared by ${review.reviewer_name}`}
                        className="h-20 w-20 overflow-hidden border border-border sm:h-24 sm:w-24"
                      >
                        <img src={image} alt={`Photo shared by ${review.reviewer_name}`} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
                <p className="mt-4 break-words text-sm font-medium text-foreground [overflow-wrap:anywhere]">{review.reviewer_name}</p>
              </article>
            ))}
          </div>
        ) : <p className="border-y border-border/70 py-6 text-sm text-muted-foreground">No customer reviews yet.</p>}

      </div>
      {selectedImage ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setSelectedImage(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Review photo"
            className="relative flex max-h-[90dvh] max-w-[min(90vw,64rem)] items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              aria-label="Close photo"
              autoFocus
              className="absolute -right-2 -top-2 z-10 rounded-full bg-background p-2 text-foreground shadow"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={selectedImage} alt="Customer review photo" className="max-h-[85dvh] max-w-full object-contain" />
          </div>
        </div>
      ) : null}
    </section>
  )
}