import { NoteMark } from "@/components/note-mark"
import { Brand } from "@/components/site/brand"
import { SiteFrame } from "@/components/site/shell"

/** Sign-in pages: the public site's look, without its menus. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <div className="rf-auth">
        <header>
          <Brand />
        </header>
        <NoteMark className="rf-auth-mark" />
        <main id="main">{children}</main>
      </div>
    </SiteFrame>
  )
}
