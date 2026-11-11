import { profile } from '@/content/profile'
import { useState } from 'react'

const initials = profile.name
  .split(/\s+/)
  .map((word) => word[0])
  .slice(0, 2)
  .join('')
  .toUpperCase()

export function Avatar({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false)
  const base = `grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`

  if (profile.avatarUrl && !failed) {
    return (
      <span aria-hidden className={`${base} bg-black/10`}>
        <img
          src={profile.avatarUrl}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      </span>
    )
  }

  return (
    <span aria-hidden className={`${base} bg-[linear-gradient(160deg,#ffb36b,#ff6b4a)] font-semibold text-white`}>
      {initials}
    </span>
  )
}
