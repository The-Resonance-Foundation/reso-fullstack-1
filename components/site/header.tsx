"use client"

import { useState } from "react"
import Link from "next/link"
import * as Dropdown from "@radix-ui/react-dropdown-menu"
import {
  CalendarHeart,
  ChevronDown,
  Drum,
  GraduationCap,
  HeartHandshake,
  Menu,
  Music,
  Newspaper,
  School,
  Star,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { Brand } from "@/components/site/brand"
import { SoundToggle } from "@/components/site/sound-toggle"
import home from "@/content/home.json"
import { routes } from "@/lib/routes"

type MenuItem = { label: string; note: string; href: string; icon: LucideIcon }
type NavItem =
  | { label: string; href: string; items?: never }
  | { label: string; items: MenuItem[] }

const nav: NavItem[] = [
  {
    label: "About",
    items: [
      { label: "Our story", note: "Mission, values and what we do", href: routes.about, icon: School },
      { label: "News", note: "Updates from chapters and events", href: routes.news, icon: Newspaper },
    ],
  },
  {
    label: "Programs",
    items: [
      { label: "Music lessons", note: "Woodwind, brass, strings and vocal", href: routes.programs, icon: Music },
      { label: "Lead To Succeed", note: "Our one-day leadership camp", href: `${routes.programs}#lead`, icon: Star },
      { label: "Region clinics", note: "The week the etudes come out", href: `${routes.programs}#clinics`, icon: Drum },
      { label: "Performances", note: "Where our students play", href: `${routes.programs}#perform`, icon: CalendarHeart },
    ],
  },
  { label: "Chapters", href: routes.chapters },
  { label: "2027 Season", href: routes.events },
  {
    label: "Get Involved",
    items: [
      { label: "Enroll", note: "Free lessons for students", href: routes.enroll, icon: GraduationCap },
      { label: "Join our team", note: "Tutor, officer or volunteer", href: routes.join, icon: Users },
      { label: "All the ways to help", note: "Teach, perform, lead or give", href: routes.getInvolved, icon: HeartHandshake },
    ],
  },
  { label: "FAQ", href: routes.faq },
  { label: "Contact", href: routes.contact },
]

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
                    <Dropdown.Content className="rf rf-menu" align="start" sideOffset={8}>
                      {entry.items.map((item) => (
                        <Dropdown.Item key={item.label} asChild>
                          <Link href={item.href}>
                            <item.icon size={20} strokeWidth={1.8} aria-hidden />
                            <span>
                              <b>{item.label}</b>
                              {item.note}
                            </span>
                          </Link>
                        </Dropdown.Item>
                      ))}
                    </Dropdown.Content>
                  </Dropdown.Portal>
                </Dropdown.Root>
              ) : (
                <Link key={entry.label} className="rf-nav-link" href={entry.href}>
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
              .flatMap<{ label: string; href: string }>((entry) => entry.items ?? [entry])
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
