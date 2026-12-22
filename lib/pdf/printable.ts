/** Shown to the reviewer, so it says how to fix it. */
export class UnprintableNameError extends Error {
  constructor() {
    super(
      "Their name uses letters our certificate can't print. Ask them to add an English spelling to their profile, then try the certificate again."
    )
  }
}

type GlyphSource = { getCharacterSet(): number[] }

// Poppins has Hindi letters, but the PDF library crashes when it lays them out.
const CRASHES = /\p{Script=Devanagari}/u

function canPrint(font: GlyphSource) {
  const glyphs = new Set(font.getCharacterSet())
  return (char: string) => glyphs.has(char.codePointAt(0)!) && !CRASHES.test(char)
}

const withoutAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "")

/** Swaps an accented letter the font lacks for the plain one, and drops the rest. */
export function printable(text: string, font: GlyphSource) {
  const prints = canPrint(font)
  return [...text.normalize("NFC")]
    .map((char) => (prints(char) ? char : [...withoutAccents(char)].filter(prints).join("")))
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * The first font that has every letter of the name, or else the first one with
 * whatever it can print of it. Null when that leaves no letters at all.
 */
export function chooseNameFont<Font extends GlyphSource>(name: string, fonts: Font[]) {
  const wanted = name.normalize("NFC").replace(/\s+/g, " ").trim()
  const font = fonts.find((candidate) => printable(wanted, candidate) === wanted) ?? fonts[0]
  const text = printable(wanted, font)
  return /\p{L}/u.test(text) ? { font, text } : null
}
