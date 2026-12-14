import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  err?: string
  children: ReactNode
}

export function Field({ label, err, children }: FieldProps) {
  return (
    <label className="block text-sm font-semibold text-white/85 mb-2.5">
      {label}
      <div className="mt-1">{children}</div>
      {err && (
        <p role="alert" className="text-maroon-300 text-xs font-medium mt-1">
          {err}
        </p>
      )}
    </label>
  )
}
