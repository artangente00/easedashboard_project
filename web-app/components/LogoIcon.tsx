'use client'

interface LogoIconProps {
  className?: string
}

export default function LogoIcon({ className = '' }: LogoIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/ease-logo.png"
      alt="EASE"
      style={{ height: 22, width: 'auto', display: 'block' }}
      className={className}
    />
  )
}
