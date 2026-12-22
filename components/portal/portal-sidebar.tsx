import Link from "next/link"
import { NoteMark } from "@/components/note-mark"
import { PortalNav, type PortalNavFlags } from "@/components/portal/portal-nav"
import { ScrollArea } from "@/components/ui/scroll-area"
import { routes } from "@/lib/routes"

export type RoleChip = {
  id: string
  label: string
  chapter: string | null
}

type PortalSidebarProps = {
  flags: PortalNavFlags
  roleChips: RoleChip[]
  badges?: Record<string, number>
}

export function PortalSidebar({ flags, roleChips, badges }: PortalSidebarProps) {
  return (
    <aside className="on-navy relative hidden w-64 shrink-0 flex-col overflow-hidden bg-background lg:flex">
      <Link
        href={routes.portal.dashboard}
        className="flex shrink-0 items-center gap-3 px-5 pb-4 pt-5"
      >
        <NoteMark className="h-10 w-8 flex-none text-gold" />
        <span className="leading-tight">
          <span className="block text-base font-bold">
            Resonance
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Member Portal
          </span>
        </span>
      </Link>

      <ScrollArea className="min-h-0 flex-1">
        <div className="px-3 pb-3 pt-1">
          <PortalNav flags={flags} instanceId="desktop" badges={badges} />
        </div>
      </ScrollArea>

      {roleChips.length > 0 ? (
        <div className="shrink-0 border-t border-sidebar-border px-4 py-4">
          <p className="text-xs font-semibold text-muted-foreground">
            Your roles
          </p>
          <ul className="mt-2.5 flex flex-col gap-2">
            {roleChips.map((chip) => (
              <li
                key={chip.id}
                className="flex items-center gap-2.5 text-[13px] font-medium text-foreground"
              >
                <span className="h-1.5 w-1.5 flex-none rounded-full bg-gold" />
                <span className="truncate">{chip.label}</span>
                {chip.chapter ? (
                  <span className="shrink-0 font-normal text-muted-foreground">
                    · {chip.chapter}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  )
}
