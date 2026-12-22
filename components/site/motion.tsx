"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

/**
 * Scroll motion for the public site. Markup opts in with data attributes:
 *
 *   data-parallax="0.3"        drifts vertically against the scroll
 *   data-rotate="24"           with data-parallax: also turns, in degrees
 *   data-scroll-x="-260,-700"  slides sideways: start px, distance px, and
 *                              optionally how far through the section it stops
 *   data-wide-only             with data-scroll-x: stay still on phones
 *   data-hero-fade             sinks and fades as the hero scrolls away
 *   data-steps                 numbered list whose line fills while reading
 *   data-count                 number counts up once when it comes into view
 *
 * Headings, cards and photos rise in on their own (see REVEAL). With no
 * JavaScript, or with reduced motion on, everything simply shows in place.
 */
const REVEAL = [
  ".rf-h2",
  ".rf-copy > p",
  ".rf-item",
  ".rf-card",
  ".rf-form",
  ".rf-give-box",
  ".rf-mission p",
  ".rf-stats",
  ".rf-calendar li",
  ".rf-ev",
  ".rf-lines > div",
  ".rf-faq details",
  ".rf-mosaic .rf-photo",
  ".rf-split > .rf-photo",
  ".rf-lead-media .rf-photo",
].join(",")

const section = (el: Element) => el.closest("section, footer, .rf-seam") ?? el.parentElement ?? el

/** 0 when the element's top meets the bottom of the window, 1 once it has left the top. */
function progress(el: Element) {
  const rect = el.getBoundingClientRect()
  return Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight + rect.height)))
}

function moveWithScroll(root: ParentNode) {
  for (const el of root.querySelectorAll<HTMLElement>("[data-parallax]")) {
    const offset = progress(section(el)) - 0.5
    const turn = Number(el.dataset.rotate ?? 0)
    el.style.transform =
      `translate3d(0,${(offset * Number(el.dataset.parallax) * 400).toFixed(1)}px,0)` +
      (turn ? ` rotate(${(offset * turn).toFixed(2)}deg)` : "")
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-scroll-x]")) {
    // Rows of text would run off a phone screen; there they only fade in.
    if ("wideOnly" in el.dataset && innerWidth < 760) {
      el.style.transform = ""
      continue
    }
    const [start, distance, stop = 1] = el.dataset.scrollX!.split(",").map(Number)
    const moved = Math.min(1, progress(section(el)) / stop)
    el.style.transform = `translate3d(${(start + moved * distance).toFixed(1)}px,0,0)`
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-hero-fade]")) {
    const gone = Math.max(0, -section(el).getBoundingClientRect().top)
    el.style.opacity = String(Math.max(0.15, 1 - gone / 900))
    el.style.transform = `translate3d(0,${(gone * 0.25).toFixed(1)}px,0)`
  }

  for (const list of root.querySelectorAll<HTMLElement>("[data-steps]")) {
    const filled = Math.min(1, Math.max(0, (progress(section(list)) - 0.25) / 0.4))
    list.style.setProperty("--filled", String(filled))
    const steps = list.querySelectorAll("li")
    steps.forEach((step, i) => {
      step.toggleAttribute("data-on", filled >= i / Math.max(1, steps.length - 1) - 0.02)
    })
  }
}

/** Counts "$25,000+" up from "$0+", leaving the text around the number alone. */
function countUp(el: HTMLElement) {
  const text = el.textContent ?? ""
  const number = text.match(/[\d,]+/)?.[0]
  if (!number) return
  const target = Number(number.replaceAll(",", ""))
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 1400)
    const value = Math.round(target * (1 - (1 - t) ** 3))
    el.textContent = t < 1 ? text.replace(number, value.toLocaleString("en-US")) : text
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export function Motion() {
  const pathname = usePathname()

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const root = document.querySelector<HTMLElement>(".rf")
    if (!root) return

    let frame = 0
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0
        root.toggleAttribute("data-scrolled", scrollY > 8)
        const length = document.documentElement.scrollHeight - innerHeight
        root.style.setProperty("--read", String(length > 0 ? scrollY / length : 0))
        moveWithScroll(root)
      })
    }

    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue
          seen.unobserve(target)
          if (target instanceof HTMLElement && "count" in target.dataset) countUp(target)
          else target.setAttribute("data-reveal", "in")
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    )
    for (const el of root.querySelectorAll<HTMLElement>(REVEAL)) {
      // Whatever is already on screen stays put, so nothing blinks on load.
      if (el.getBoundingClientRect().top < innerHeight * 0.9) continue
      const order = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0
      el.style.setProperty("--reveal-delay", `${Math.min(order % 4, 3) * 80}ms`)
      el.setAttribute("data-reveal", "")
      seen.observe(el)
    }
    root.querySelectorAll("[data-count]").forEach((el) => seen.observe(el))

    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    onScroll()
    return () => {
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onScroll)
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [pathname])

  return null
}
