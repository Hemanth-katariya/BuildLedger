import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-accent text-white",
        secondary: "border-transparent bg-surface-2 text-text-secondary",
        outline: "border-border text-text-secondary",
        success: "border-transparent bg-success-light text-success",
        danger: "border-transparent bg-danger-light text-danger",
        warning: "border-transparent bg-warning-light text-warning",
        info: "border-transparent bg-info-light text-info",
        labor: "border-transparent bg-cat-labor-bg text-cat-labor",
        materials: "border-transparent bg-cat-materials-bg text-cat-materials",
        equipment: "border-transparent bg-cat-equipment-bg text-cat-equipment",
        transport: "border-transparent bg-cat-transport-bg text-cat-transport",
        permits: "border-transparent bg-cat-permits-bg text-cat-permits",
        misc: "border-transparent bg-cat-misc-bg text-cat-misc",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({ className, variant, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
