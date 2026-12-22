import Image from "next/image"
import Link from "next/link"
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

export function ArchPattern({ fill = "#EDE9E8" }: { fill?: string }) {
  return (
    <svg className="rf-pattern" aria-hidden="true">
      <defs>
        <pattern id="arch" width="160" height="225" patternUnits="userSpaceOnUse">
          <path
            d="M0 0 H160 V225 H0 Z M15 219 V65 A65 65 0 0 1 145 65 V219 Q80 171 15 219 Z"
            fill={fill}
            fillRule="evenodd"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#arch)" />
    </svg>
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
      <ArchPattern fill={dark ? "#232D52" : undefined} />
      <div className={`rf-wrap${photo ? " rf-has-photo" : ""}`}>
        <div className="rf-hero-text">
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
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        {children}
      </div>
    </section>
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
