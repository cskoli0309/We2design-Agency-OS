import { cn } from '@/lib/utils'

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'gray'

const variants: Record<Variant, string> = {
  default:  'bg-slate-100 text-slate-700',
  success:  'bg-emerald-50 text-emerald-700',
  warning:  'bg-amber-50 text-amber-700',
  danger:   'bg-red-50 text-red-700',
  info:     'bg-blue-50 text-blue-700',
  purple:   'bg-violet-50 text-violet-700',
  gray:     'bg-slate-100 text-slate-500',
}

export function projectStatusVariant(status: string): Variant {
  const m: Record<string, Variant> = {
    'Lead': 'info', 'In Discussion': 'purple', 'Active': 'success',
    'On Hold': 'warning', 'Completed': 'gray', 'Cancelled': 'danger',
  }
  return m[status] ?? 'default'
}

export function priorityVariant(p: string): Variant {
  return p === 'High' ? 'danger' : p === 'Medium' ? 'warning' : 'success'
}

export function paymentVariant(s: string): Variant {
  return s === 'Paid' ? 'success' : s === 'Partial' ? 'warning' : 'danger'
}

export function workloadVariant(s: string): Variant {
  return s === 'Overloaded' ? 'danger' : s === 'Balanced' ? 'success' : 'info'
}

export function Badge({ children, variant = 'default', className }: {
  children: React.ReactNode
  variant?: Variant
  className?: string
}) {
  return (
    <span className={cn('badge', variants[variant], className)}>
      {children}
    </span>
  )
}
