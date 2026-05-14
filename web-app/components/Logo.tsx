'use client'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const heightMap = { sm: 28, md: 36, lg: 44, xl: 52 }

export default function Logo({ size = 'md', className = '' }: LogoProps) {
  const h = heightMap[size]
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/ease-logo.png"
      alt="EASE Compliance Advisors"
      style={{ height: h, width: 'auto', display: 'block' }}
      className={className}
    />
  )
}
