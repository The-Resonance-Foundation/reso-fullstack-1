import { SiteFooter } from "@/components/site/footer"
import { SiteHeader } from "@/components/site/header"
import { Motion } from "@/components/site/motion"
import { SoundNotes } from "@/components/site/sound-notes"
import { getSession } from "@/lib/auth/session"
import "./site.css"

/** Theme, sounds and motion shared by the public site and the sign-in pages. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rf">
      <a className="rf-skip" href="#main">
        Skip to content
      </a>
      <SoundNotes />
      <Motion />
      {children}
    </div>
  )
}

/** Header and footer for every public page. The portal has its own. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const isAuthenticated = Boolean(await getSession())

  return (
    <SiteFrame>
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main id="main">{children}</main>
      <SiteFooter isAuthenticated={isAuthenticated} />
    </SiteFrame>
  )
}
