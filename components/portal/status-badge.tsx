import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_TINT = {
  success: "border-transparent bg-success/15 text-success",
  warning: "border-transparent bg-warning/15 text-warning",
  destructive: "border-transparent bg-destructive/15 text-destructive",
}

/** Statuses not listed here get the plain grey badge. */
const TINTS: Record<string, string> = {
  active: STATUS_TINT.success,
  accepted: STATUS_TINT.success,
  approved: STATUS_TINT.success,
  completed: STATUS_TINT.success,
  published: STATUS_TINT.success,
  going: STATUS_TINT.success,
  applied: STATUS_TINT.warning,
  interested: STATUS_TINT.warning,
  pending: STATUS_TINT.warning,
  assigned: STATUS_TINT.warning,
  scheduled: STATUS_TINT.warning,
  draft: STATUS_TINT.warning,
  maybe: STATUS_TINT.warning,
  rejected: STATUS_TINT.destructive,
  declined: STATUS_TINT.destructive,
  cancelled: STATUS_TINT.destructive,
  no_show: STATUS_TINT.destructive,
  refunded: STATUS_TINT.destructive,
  reversed: STATUS_TINT.destructive,
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string
  label?: string
  className?: string
}) {
  const tint = TINTS[status]
  const text = label ?? (status.charAt(0).toUpperCase() + status.slice(1)).replace("_", " ")

  if (!tint) {
    return (
      <Badge variant="secondary" className={className}>
        {text}
      </Badge>
    )
  }

  return (
    <Badge variant="outline" className={cn(tint, className)}>
      {text}
    </Badge>
  )
}
