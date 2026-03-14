import React from 'react'

export const Skeleton = ({ className = '', rounded = 'rounded' }) => (
  <div
    className={`${rounded} bg-surface-2 ${className}`}
    style={{
      background: 'linear-gradient(90deg, #1A1A2E 25%, #2A2A4A 50%, #1A1A2E 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
    }}
  />
)

export const SkeletonText = ({ lines = 3, className = '' }) => (
  <div className={`space-y-2 ${className}`}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className="h-3"
        style={{ width: i === lines - 1 ? '60%' : '100%' }}
      />
    ))}
  </div>
)

export const SkeletonCard = ({ className = '' }) => (
  <div className={`card p-5 space-y-4 ${className}`}>
    <div className="flex items-start justify-between">
      <div className="space-y-2 flex-1">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-16" />
      </div>
      <Skeleton className="w-10 h-10 rounded-xl" />
    </div>
    <Skeleton className="h-2 w-full" />
  </div>
)

export const SkeletonRow = ({ cols = 5 }) => (
  <tr className="border-b border-border/50">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="py-3 px-4">
        <Skeleton className={`h-3 ${i === 0 ? 'w-32' : i === cols - 1 ? 'w-16' : 'w-24'}`} />
      </td>
    ))}
  </tr>
)

export default Skeleton
