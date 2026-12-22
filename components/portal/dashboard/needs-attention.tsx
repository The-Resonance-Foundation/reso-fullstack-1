import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type AttentionItem = { label: string; count: number; href: string }

export function NeedsAttention({ items }: { items: AttentionItem[] }) {
  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-1">
        <CardTitle className="flex items-center gap-2.5 text-base">
          <span className="animate-pulse-ring h-2 w-2 rounded-full bg-gold" />
          Needs your attention
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-center gap-2.5 border-b border-border px-1 py-3 text-sm last:border-b-0"
          >
            <span className="min-w-0 flex-1 font-medium">{item.label}</span>
            <span className="font-bold text-primary">{item.count}</span>
            <ChevronRight
              className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}
