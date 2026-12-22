"use client"

import { useEffect, useRef, useState } from "react"

/** Sticky on-page links that mark the section being read. */
export function SectionTabs({ tabs }: { tabs: readonly (readonly [id: string, label: string])[] }) {
  const [active, setActive] = useState("")
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting)
        // With nothing new in view, clear the tab whose section was just left.
        setActive((id) =>
          current ? current.target.id : entries.some((e) => e.target.id === id) ? "" : id
        )
      },
      { rootMargin: "-45% 0px -50% 0px" }
    )
    for (const [id] of tabs) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [tabs])

  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (link) row.current!.scrollLeft = link.offsetLeft - 40
  }, [active])

  return (
    <nav className="rf-tabs" aria-label="On this page">
      <div className="rf-wrap" ref={row}>
        {tabs.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>
            {label}
          </a>
        ))}
      </div>
    </nav>
  )
}
