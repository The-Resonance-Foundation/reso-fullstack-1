import Image from "next/image"
import Link from "next/link"
import { NoteMark } from "@/components/note-mark"
import { routes } from "@/lib/routes"
import { imagePath } from "@/lib/utils"

type PhotoProps = {
  /** Path under public/images. */
  file: string
  alt: string
  position?: string
  sizes: string
  className?: string
  priority?: boolean
}

export function Photo({ file, alt, position, sizes, className = "", priority }: PhotoProps) {
  return (
    <div className={`rf-photo ${className}`}>
      <Image
        src={imagePath(file)}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        style={{ objectPosition: position }}
      />
    </div>
  )
}

/** The arch-window pattern, drifting as the page scrolls. */
export function ArchPattern({ white, drift = 0.45 }: { white?: boolean; drift?: number }) {
  return (
    <div
      className={`rf-pattern${white ? " rf-pattern-white" : ""}`}
      data-parallax={drift}
      aria-hidden="true"
    />
  )
}

type PageHeroProps = {
  /** Breadcrumb name. */
  page: string
  title: React.ReactNode
  lede: string
  photo?: Omit<PhotoProps, "sizes">
  dark?: boolean
  /** Buttons. */
  children?: React.ReactNode
}

export function PageHero({ page, title, lede, photo, dark, children }: PageHeroProps) {
  return (
    <section className={`rf-page-hero${dark ? " rf-dark" : ""}`}>
      <ArchPattern white={dark} />
      {!photo && <NoteMark className="rf-hero-mark" />}
      <div className={`rf-wrap${photo ? " rf-has-photo" : ""}`}>
        <div className="rf-hero-text" data-hero-fade>
          <nav className="rf-crumbs" aria-label="Breadcrumb">
            <Link href={routes.home}>Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{page}</span>
          </nav>
          <h1>{title}</h1>
          <p className="rf-lede">{lede}</p>
          {children && <div className="rf-btn-row">{children}</div>}
        </div>
        {photo && <Photo {...photo} priority sizes="(max-width: 1000px) 100vw, 600px" />}
      </div>
    </section>
  )
}

/** The highlighted word in a page title. */
export function Mark({ children }: { children: React.ReactNode }) {
  return <span className="rf-mark">{children}</span>
}

type GiveBoxProps = {
  title: string
  body: string
  children: React.ReactNode
}

export function GiveBox({ title, body, children }: GiveBoxProps) {
  return (
    <section className="rf-wrap rf-give">
      <div className="rf-give-box">
        <NoteMark className="rf-deco" />
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        {children}
      </div>
    </section>
  )
}

export function ExternalLink(props: Omit<React.ComponentProps<"a">, "target" | "rel">) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />
}

/** A number that counts up when it scrolls into view, with its caption. */
export function Stat({ value, label }: { value?: string; label: string }) {
  return (
    <div>
      <b data-count>{value}</b>
      {label}
    </div>
  )
}

/** Short headed paragraphs, laid out by the grid around them. */
export function Items({
  items,
  className = "rf-item",
}: {
  items: readonly { title: string; body: string }[]
  className?: string
}) {
  return items.map((item) => (
    <div key={item.title} className={className}>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
    </div>
  ))
}

/** The oversized outlined year behind the season listings. */
export function SeasonYear() {
  return (
    <p className="rf-season-year" data-parallax="0.25" aria-hidden="true">
      2027
    </p>
  )
}

export function Ticks({ items }: { items: readonly string[] }) {
  return (
    <ul className="rf-ticks">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** A titled list separated by thin lines. */
export function LineList({ items }: { items: readonly { title: string; body: string }[] }) {
  return (
    <dl className="rf-lines">
      {items.map((item) => (
        <div key={item.title}>
          <dt>{item.title}</dt>
          <dd>{item.body}</dd>
        </div>
      ))}
    </dl>
  )
}
