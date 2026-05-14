'use client'

interface AvatarProps {
  src?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function Avatar({ src, name, size = 'md', className = '' }: AvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  }

  const getInitials = (name: string): string => {
    if (!name || name.trim().length === 0) return 'U'
    const parts = name.trim().split(' ').filter(p => p.length > 0)
    if (parts.length >= 2) {
      const first = parts[0] ?? ''
      const last = parts[parts.length - 1] ?? ''
      return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase()
    }
    if (parts.length === 1) {
      return (parts[0] ?? '').charAt(0).toUpperCase()
    }
    return 'U'
  }

  const initials = getInitials(name || 'User')

  return (
    <div className={`relative ${sizeClasses[size]} ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeClasses[size]} rounded-full object-cover border-2 border-gray-200 dark:border-gray-600`}
          key={src}
          onError={(e) => {
            // Fallback to initial if image fails to load
            const target = e.target as HTMLImageElement
            target.style.display = 'none'
            const fallback = target.nextElementSibling as HTMLElement
            if (fallback) {
              fallback.style.display = 'flex'
            }
          }}
        />
      ) : null}
      <div
        className={`${sizeClasses[size]} bg-gradient-to-br from-[#3b82f6] to-blue-600 rounded-full flex items-center justify-center text-white font-semibold ${src ? 'hidden absolute inset-0' : ''}`}
      >
        {initials}
      </div>
    </div>
  )
}

