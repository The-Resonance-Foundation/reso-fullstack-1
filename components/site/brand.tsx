import Link from "next/link"
import { routes } from "@/lib/routes"

export function Brand() {
  return (
    <Link href={routes.home} className="rf-brand" aria-label="The Resonance Foundation home">
      <svg width="34" height="44" viewBox="0 0 150 192" aria-hidden="true">
        <circle cx="46" cy="150" r="30" fill="none" stroke="currentColor" strokeWidth="20" />
        <path
          d="M66 150 V2 C98 5 124 17 146 36 L131 51 C117 39 102 31 86 26 V150 Z"
          fill="currentColor"
        />
      </svg>
      <span className="rf-brand-word">
        <b>THE RESONANCE</b>
        FOUNDATION
      </span>
    </Link>
  )
}
