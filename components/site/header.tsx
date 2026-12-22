"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import * as Dropdown from "@radix-ui/react-dropdown-menu"
import { ChevronDown, Menu, Volume2, VolumeX, X } from "lucide-react"
import { Brand } from "@/components/site/brand"
import { poppins } from "@/components/site/font"
import home from "@/content/home.json"
import { readMuted, storeMuted } from "@/lib/marketing/resonance-audio"
import { routes } from "@/lib/routes"

type NavItem = {
  label: string
  href?: string
  items?: { label: string; note: string; href: string }[]
}

const nav: NavItem[] = [
  {
    label: "About",
    items: [
      { label: "Our story", note: "Mission, values and what we do", href: routes.about },
      { label: "News", note: "Updates from chapters and events", href: routes.news },
    ],
  },
  {
    label: "Programs",
    items: [
      { label: "Music lessons", note: "Woodwind, brass, strings and vocal", href: routes.programs },
      { label: "Lead To Succeed", note: "Our one-day leadership camp", href: `${routes.programs}#lead` },
      { label: "Region clinics", note: "The week the etudes come out", href: `${routes.programs}#clinics` },
      { label: "Performances", note: "Where our students play", href: `${routes.programs}#perform` },
    ],
  },
  { label: "Chapters", href: routes.chapters },
  { label: "2027 Season", href: routes.events },
  {
    label: "Get Involved",
    items: [
      { label: "Enroll", note: "Free lessons for students", href: routes.enroll },
      { label: "Join our team", note: "Tutor, officer or volunteer", href: routes.join },
      { label: "All the ways to help", note: "Teach, perform, lead or give", href: routes.getInvolved },
    ],
  },
  { label: "FAQ", href: routes.faq },
  { label: "Contact", href: routes.contact },
]

function subscribeMuted(onChange: () => void) {
  window.addEventListener("noc-sound", onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener("noc-sound", onChange)
    window.removeEventListener("storage", onChange)
  }
}

function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, readMuted, () => false)
  const Icon = muted ? VolumeX : Volume2
  return (
    <button
      type="button"
      className="rf-sound"
      onClick={() => {
        storeMuted(!muted)
        window.dispatchEvent(new CustomEvent("noc-sound", { detail: { muted: !muted } }))
      }}
    >
      <Icon size={16} aria-hidden /> {muted ? "Sound off" : "Sound on"}
    </button>
  )
}

export function SiteHeader({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [open, setOpen] = useState(false)
  const account = isAuthenticated
    ? { label: "Dashboard", href: routes.portal.dashboard }
    : { label: "Log In", href: routes.auth.login }
  const close = () => setOpen(false)

  const actions = (
    <div className="rf-nav-cta">
      <Link className="rf-btn rf-btn-sm" href={routes.enroll} onClick={close}>
        Enroll
      </Link>
      <Link className="rf-btn rf-btn-gold rf-btn-sm" href={routes.donate} onClick={close}>
        Donate
      </Link>
    </div>
  )

  return (
    <>
      <div className="rf-promo">
        <div className="rf-wrap">
          <p>
            {home.announcement.text} <Link href={routes.donate}>{home.announcement.cta}</Link>
          </p>
          <div className="rf-promo-side">
            <SoundToggle />
            <Link href={account.href}>{account.label}</Link>
          </div>
        </div>
      </div>

      <header className="rf-header">
        <div className="rf-wrap">
          <Brand />
          <nav className="rf-nav" aria-label="Main">
            {nav.map((entry) =>
              entry.items ? (
                <Dropdown.Root key={entry.label} modal={false}>
                  <Dropdown.Trigger className="rf-nav-link">
                    {entry.label} <ChevronDown size={14} strokeWidth={2.6} aria-hidden />
                  </Dropdown.Trigger>
                  <Dropdown.Portal>
                    {/* Portals render in <body>, so the menu carries the theme classes itself. */}
                    <Dropdown.Content className={`${poppins.variable} rf rf-menu`} align="start" sideOffset={8}>
                      {entry.items.map((item) => (
                        <Dropdown.Item key={item.label} asChild>
                          <Link href={item.href}>
                            <b>{item.label}</b>
                            {item.note}
                          </Link>
                        </Dropdown.Item>
                      ))}
                    </Dropdown.Content>
                  </Dropdown.Portal>
                </Dropdown.Root>
              ) : (
                <Link key={entry.label} className="rf-nav-link" href={entry.href!}>
                  {entry.label}
                </Link>
              )
            )}
            {actions}
          </nav>
          <button
            type="button"
            className="rf-menu-btn"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </button>
        </div>
        <nav id="mobile-menu" className="rf-mobile" data-open={open} aria-label="Mobile">
          {actions}
          <ul>
            {nav
              .flatMap((entry) => entry.items ?? [{ label: entry.label, href: entry.href! }])
              .concat(account)
              .map((item) => (
                <li key={item.label}>
                  <Link href={item.href} onClick={close}>
                    {item.label}
                  </Link>
                </li>
              ))}
            <li>
              <SoundToggle />
            </li>
          </ul>
        </nav>
      </header>
    </>
  )
}
