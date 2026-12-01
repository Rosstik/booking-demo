import type { InputHTMLAttributes, ReactNode } from 'react'
import { forwardRef } from 'react'

// shadcn/ui-style radio "chip" that works with react-hook-form's register()
export const Choice = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }>(
  ({ label, ...props }, ref) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3.5 py-2 text-[15px] hover:border-muted has-checked:border-primary has-checked:bg-primary/8 has-focus-visible:outline-3 has-focus-visible:outline-primary/40">
      <input ref={ref} type="radio" className="size-[18px] accent-primary" {...props} />
      {label}
    </label>
  ),
)
Choice.displayName = 'Choice'
