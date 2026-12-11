'use client'

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <div className="max-w-md">
        <p className="mb-3 text-sm tracking-[0.2em] text-muted-foreground">WHISPERING WILLOW</p>
        <h1 className="text-3xl font-medium">We’ll be right back</h1>
        <p className="mt-3 text-muted-foreground">
          The store is temporarily unavailable. Please try again in a moment.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-foreground px-6 py-3 text-sm text-background"
        >
          Try again
        </button>
      </div>
    </main>
  )
}
