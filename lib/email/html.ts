/** Markup that is already safe to put in an email. */
export class SafeHtml {
  constructor(readonly value: string) {}
}

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")

type Part = string | number | SafeHtml | null | undefined | false | SafeHtml[]

function render(part: Part): string {
  if (part === null || part === undefined || part === false) return ""
  if (part instanceof SafeHtml) return part.value
  if (Array.isArray(part)) return part.map(render).join("")
  return escapeHtml(String(part))
}

/**
 * Builds email markup. Everything interpolated is escaped, so a name like
 * "<a href=...>" shows up as text. Nest html`...` for optional lines:
 *
 *   html`<p>Hi ${name},</p>${place && html`<p>Where: ${place}</p>`}`
 */
export function html(strings: TemplateStringsArray, ...parts: Part[]) {
  return new SafeHtml(
    strings.reduce((out, text, i) => out + render(parts[i - 1]) + text)
  )
}

export const button = (href: string, label: string) =>
  html`<p><a href="${href}" style="display:inline-block;background:#1c2447;color:#ffffff;text-decoration:none;border-radius:999px;padding:12px 24px;font-weight:600">${label}</a></p>`
