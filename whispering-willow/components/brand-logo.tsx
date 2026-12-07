import Image from 'next/image'

type BrandLogoProps = {
  className?: string
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <a
      href="/"
      className={`mx-auto flex h-[50px] w-[115px] shrink-0 items-center justify-center overflow-hidden sm:h-[56px] sm:w-[130px] ${className}`}
      aria-label="Whispering Willow home"
    >
      <Image
        src="/whispering-willow-wordmark.png"
        alt="Whispering Willow"
        width={160}
        height={80}
        className="h-full w-full object-cover object-center"
      />
    </a>
  )
}
