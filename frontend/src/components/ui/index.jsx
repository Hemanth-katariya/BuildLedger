// frontend/src/components/ui/index.jsx
// Shared custom UI components + barrel exports for all shadcn components

import React from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

/* ── Spinner ── */
export function Spinner({ size = 20, className }) {
  return <Loader2 className={cn("animate-spin text-text-tertiary", className)} style={{ width: size, height: size }} />
}

/* ── StatCard ── */
export function StatCard({ label, value, subtitle, icon: Icon, accent = false, trend, className }) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-[var(--radius-lg)] border p-5 transition-all duration-300 hover:shadow-md",
      accent
        ? "bg-gradient-to-br from-accent/10 via-accent/5 to-transparent border-accent/20"
        : "bg-surface border-border",
      className
    )}>
      {accent && (
        <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-accent/10 blur-2xl" />
      )}
      <div className="flex items-start justify-between relative">
        <div className="space-y-1">
          <p className="text-sm font-medium text-text-secondary">{label}</p>
          <p className={cn(
            "text-2xl font-bold tracking-tight",
            accent ? "text-accent" : "text-text-primary"
          )}>{value}</p>
          {subtitle && (
            <p className="text-xs text-text-tertiary">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={cn(
            "flex items-center justify-center h-10 w-10 rounded-[var(--radius-md)]",
            accent ? "bg-accent/15 text-accent" : "bg-surface-2 text-text-tertiary"
          )}>
            <Icon size={20} />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={cn(
          "mt-2 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full",
          trend >= 0 ? "bg-success-light text-success" : "bg-danger-light text-danger"
        )}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </div>
      )}
    </div>
  )
}

/* ── Empty State ── */
export function Empty({ icon: Icon, title, subtitle, action, className }) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center py-16 px-4 text-center",
      className
    )}>
      {Icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-2">
          <Icon size={28} className="text-text-tertiary" />
        </div>
      )}
      {title && (
        <h3 className="text-lg font-semibold text-text-primary mb-1">{title}</h3>
      )}
      {subtitle && (
        <p className="text-sm text-text-secondary max-w-sm mb-4">{subtitle}</p>
      )}
      {action && action}
    </div>
  )
}

/* ── SelectField (simple native select with label) ── */
export function SelectField({ label, error, className, children, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-medium text-text-secondary">{label}</label>
      )}
      <select
        className={cn(
          "flex h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-text-primary",
          "transition-all duration-200 appearance-none cursor-pointer",
          "focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent",
          "hover:border-border-strong",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:16px] bg-[right_8px_center] bg-no-repeat pr-8",
          error && "border-danger focus:ring-danger/20 focus:border-danger",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p className="text-xs text-danger mt-1">{error}</p>
      )}
    </div>
  )
}

// Re-export all shadcn components for convenience
export { Button, buttonVariants } from './button'
export { Input } from './input'
export { Textarea } from './textarea'
export { Badge, badgeVariants } from './badge'
export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from './card'
export { Dialog, DialogPortal, DialogOverlay, DialogClose, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from './dialog'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './tabs'
export { Avatar, AvatarImage, AvatarFallback } from './avatar'
export { Progress } from './progress'
export { Separator } from './separator'
export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption } from './table'
export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from './dropdown-menu'
