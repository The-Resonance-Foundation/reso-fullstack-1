import { SiteShell } from "@/components/site/shell"
import { VisitorStats } from "@/components/site/visitor-stats"

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      {children}
      <VisitorStats />
    </SiteShell>
  )
}
