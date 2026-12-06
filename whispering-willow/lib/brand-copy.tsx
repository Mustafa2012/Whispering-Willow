import type { ReactNode } from 'react'

export function brandCopy(text: string): ReactNode {
  return text.split(/(Whispering Willow)/gi).map((part, index) =>
    part.toLowerCase() === 'whispering willow'
      ? <span key={index} className="text-gold">{part}</span>
      : part,
  )
}
