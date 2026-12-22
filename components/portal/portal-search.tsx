"use client"

import { useEffect, useId, useState } from "react"
import { useRouter } from "next/navigation"
import { CornerDownLeft, Search } from "lucide-react"
import { buildPortalNav, type PortalNavFlags } from "@/components/portal/portal-nav"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type PaletteItem = {
  label: string
  group: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

function PageOption({
  id,
  item,
  active,
  onHover,
  onSelect,
}: {
  id: string
  item: PaletteItem
  active: boolean
  onHover: () => void
  onSelect: () => void
}) {
  const Icon = item.icon
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      ref={(element) => {
        if (active) element?.scrollIntoView({ block: "nearest" })
      }}
      onMouseMove={onHover}
      onClick={onSelect}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
        active && "bg-accent"
      )}
    >
      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-gold-soft text-primary">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
      <span className="flex-none text-xs text-muted-foreground">{item.group}</span>
      {active ? (
        <CornerDownLeft className="h-3.5 w-3.5 flex-none text-muted-foreground" aria-hidden />
      ) : null}
    </li>
  )
}

/** Finds any page the member can open. Also opens with Command or Ctrl + K. */
export function PortalSearch({ flags }: { flags: PortalNavFlags }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const listId = useId()

  const text = query.trim().toLowerCase()
  const filtered: PaletteItem[] = buildPortalNav(flags)
    .flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
    .filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(text))
  const optionId = (index: number) => `${listId}-${index}`

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setQuery("")
      setCursor(0)
    }
    setOpen(next)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((prev) => {
          if (!prev) {
            setQuery("")
            setCursor(0)
          }
          return !prev
        })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function go(item: PaletteItem | undefined) {
    if (!item) return
    setOpen(false)
    router.push(item.href)
  }

  function onInputKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setCursor((c) => Math.min(c + 1, filtered.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setCursor((c) => Math.max(c - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      go(filtered[cursor])
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        aria-label="Search the portal"
        className="hidden h-9 w-full max-w-[380px] items-center gap-2.5 rounded-xl bg-muted px-3.5 text-left text-sm text-muted-foreground transition-colors hover:bg-accent md:flex"
      >
        <Search className="h-4 w-4 flex-none opacity-70" aria-hidden />
        <span className="min-w-0 flex-1 truncate">Jump to a page</span>
        <kbd className="flex-none rounded-md border border-border bg-card px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
          ⌘K
        </kbd>
      </button>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        aria-label="Search the portal"
        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
      >
        <Search className="h-4 w-4" aria-hidden />
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="top-[12%] max-h-[76dvh] max-w-lg translate-y-0 gap-0 overflow-hidden p-0">
          <DialogTitle className="sr-only">Jump to a page</DialogTitle>
          <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
            <Search className="h-4 w-4 flex-none text-muted-foreground" aria-hidden />
            <input
              autoFocus
              role="combobox"
              aria-label="Page name"
              aria-expanded={filtered.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={filtered.length ? optionId(cursor) : undefined}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setCursor(0)
              }}
              onKeyDown={onInputKey}
              placeholder="Where do you want to go?"
              className="min-w-0 flex-1 bg-transparent text-base md:text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          {filtered.length ? (
            <ul
              id={listId}
              role="listbox"
              aria-label="Pages"
              className="max-h-80 overflow-y-auto p-2"
            >
              {filtered.map((item, index) => (
                <PageOption
                  key={item.href}
                  id={optionId(index)}
                  item={item}
                  active={index === cursor}
                  onHover={() => setCursor(index)}
                  onSelect={() => go(item)}
                />
              ))}
            </ul>
          ) : (
            <p role="status" className="px-5 py-8 text-center text-sm text-muted-foreground">
              No page matches &ldquo;{query}&rdquo;
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
