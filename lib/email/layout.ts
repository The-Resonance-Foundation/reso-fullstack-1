import { publicSiteUrl } from "@/lib/config/url"
import { html, type SafeHtml } from "@/lib/email/html"

/** A full link to a page on the site, for buttons in emails. */
export const siteLink = (path: string) => `${publicSiteUrl()}${path}`

/**
 * The frame every email shares. Both text and background colours are set, so
 * dark-mode mail apps change them together or not at all.
 */
export function emailLayout({
  greeting,
  body,
  signOff,
}: {
  /** "Hello" or "Hi Sam", without the comma. */
  greeting?: string
  body: SafeHtml
  /** "Happy playing", without the comma. */
  signOff?: string
}) {
  return html`<div style="background:#ffffff;color:#1c2447;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;padding:24px 16px">
<div style="max-width:560px;margin:0 auto">
<p style="font-size:13px;font-weight:700;border-bottom:1px solid #d9dbe4;padding-bottom:12px;margin:0 0 20px">The Resonance Foundation</p>
${greeting && html`<p>${greeting},</p>`}
${body}
${signOff && html`<p>${signOff},<br/>The Resonance Foundation</p>`}
</div>
</div>`
}
