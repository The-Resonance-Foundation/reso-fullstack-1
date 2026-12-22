export function messagePreview(body: string, max = 80) {
  const text = body.replace(/\s+/g, " ").trim()
  return text.length <= max ? text : `${text.slice(0, max)}…`
}

type TextPart = { text: string; href?: string }

/** Splits a message so web addresses can be shown as links. Only http and https. */
export function splitLinks(body: string): TextPart[] {
  const parts: TextPart[] = []
  let end = 0
  for (const match of body.matchAll(/https?:\/\/[^\s<>"]+/gi)) {
    // A full stop or bracket after an address belongs to the sentence.
    const address = match[0].replace(/[.,!?;:'")\]]+$/, "")
    if (!/^https?:\/\/[^/]/i.test(address)) continue
    if (match.index > end) parts.push({ text: body.slice(end, match.index) })
    parts.push({ text: address, href: address })
    end = match.index + address.length
  }
  if (end < body.length) parts.push({ text: body.slice(end) })
  return parts
}
