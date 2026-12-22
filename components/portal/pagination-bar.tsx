import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

function PageButton({ href, children }: { href: string | null; children: React.ReactNode }) {
  if (!href) {
    return (
      <Button variant="outline" size="sm" disabled>
        {children}
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{children}</Link>
    </Button>
  )
}

/** Newer and older links for tables the server pages with ?page=N. */
export function PaginationBar({
  page,
  hasMore,
  basePath,
}: {
  page: number
  hasMore: boolean
  basePath: string
}) {
  if (page <= 1 && !hasMore) return null
  return (
    <nav aria-label="Pages" className="flex items-center justify-between pt-4">
      <PageButton href={page > 1 ? `${basePath}?page=${page - 1}` : null}>
        <ChevronLeft aria-hidden />
        Newer
      </PageButton>
      <span className="text-xs text-muted-foreground">Page {page}</span>
      <PageButton href={hasMore ? `${basePath}?page=${page + 1}` : null}>
        Older
        <ChevronRight aria-hidden />
      </PageButton>
    </nav>
  )
}
