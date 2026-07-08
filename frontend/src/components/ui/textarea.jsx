import * as React from "react"
import { cn } from "@/lib/utils"

const Textarea = React.forwardRef(({ className, label, error, ...props }, ref) => {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-text-primary",
          "placeholder:text-text-tertiary",
          "transition-all duration-200 resize-y",
          "focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent",
          "hover:border-border-strong",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-danger focus:ring-danger/20 focus:border-danger",
          className
        )}
        ref={ref}
        {...props}
      />
      {error && (
        <p className="text-xs text-danger mt-1">{error}</p>
      )}
    </div>
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
