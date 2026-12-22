import Link from "next/link"
import { NoteMark } from "@/components/note-mark"
import { routes } from "@/lib/routes"

export function Brand() {
  return (
    <Link href={routes.home} className="rf-brand" aria-label="The Resonance Foundation home">
      <NoteMark className="rf-brand-mark" />
      <span className="rf-brand-word">
        <b>THE RESONANCE</b>
        FOUNDATION
      </span>
    </Link>
  )
}
