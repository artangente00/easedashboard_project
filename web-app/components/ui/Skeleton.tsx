'use client'

interface SkeletonProps {
  className?: string
  variant?: 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
  lines?: number
}

function Skeleton({ 
  className = '', 
  variant = 'rectangular',
  width,
  height,
  lines = 1
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-gray-200 dark:bg-gray-700 rounded'
  
  const variantClasses = {
    text: 'h-4',
    circular: 'rounded-full',
    rectangular: 'rounded'
  }

  const style: React.CSSProperties = {}
  if (width) style.width = typeof width === 'number' ? `${width}px` : width
  if (height) style.height = typeof height === 'number' ? `${height}px` : height

  if (lines > 1) {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
            style={i === lines - 1 ? { width: '75%', ...style } : style}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      style={style}
    />
  )
}

export default Skeleton

// Pre-built skeleton components
export function ActivityFeedSkeleton() {
  const SkeletonItem = Skeleton
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="border rounded-lg p-4 bg-white dark:bg-gray-800">
          <div className="flex items-start gap-3">
            <SkeletonItem variant="circular" width={20} height={20} />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <SkeletonItem width="30%" height={16} />
                <SkeletonItem width="20%" height={12} />
              </div>
              <SkeletonItem lines={2} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function TicketListSkeleton() {
  const SkeletonItem = Skeleton
  return (
    <div className="space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1 space-y-2">
              <SkeletonItem width="40%" height={14} />
              <SkeletonItem width="60%" height={16} />
            </div>
            <SkeletonItem width={60} height={20} />
          </div>
          <SkeletonItem lines={2} />
          <div className="flex items-center gap-2 mt-2">
            <SkeletonItem width={80} height={20} />
            <SkeletonItem width={60} height={20} />
          </div>
        </div>
      ))}
    </div>
  )
}

