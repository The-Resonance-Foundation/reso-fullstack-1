import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type DashboardCardProps = {
  title: string
  description: string
  /** Charts bring their own space for the axis on the left. */
  isChart?: boolean
  className?: string
  children: React.ReactNode
}

export function DashboardCard({
  title,
  description,
  isChart,
  className,
  children,
}: DashboardCardProps) {
  return (
    <Card className={cn("animate-fade-up", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className={isChart ? "pl-0" : undefined}>{children}</CardContent>
    </Card>
  )
}
