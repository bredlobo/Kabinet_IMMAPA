import type { ReactNode } from 'react'

interface BadgeProps {
  className?: string
  children: ReactNode
}

export function Badge({
  className = 'bg-white/[0.07] text-navy-200 border border-white/15',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${className}`}
    >
      {children}
    </span>
  )
}
