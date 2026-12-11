'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px', textAlign: 'center', fontFamily: 'serif' }}>
          <div>
            <p style={{ fontSize: '14px', letterSpacing: '0.2em' }}>WHISPERING WILLOW</p>
            <h1>We’ll be right back</h1>
            <p>The store is temporarily unavailable. Please try again in a moment.</p>
            <button type="button" onClick={reset} style={{ marginTop: '16px', borderRadius: '999px', border: 0, padding: '12px 24px', cursor: 'pointer' }}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
