import { poppins } from "@/components/site/font"
import { SiteFooter } from "@/components/site/footer"
import { SiteHeader } from "@/components/site/header"
import { SoundNotes } from "@/components/site/sound-notes"
import { getSession } from "@/lib/auth/dal"
import "./site.css"

/** Header, footer and theme for every public page. The portal has its own. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const session = await getSession()

  return (
    <div className={`${poppins.variable} rf`}>
      <a className="rf-skip" href="#main">
        Skip to content
      </a>
      <SoundNotes />
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main id="main">{children}</main>
      <SiteFooter isAuthenticated={Boolean(session)} />
    </div>
  )
}
