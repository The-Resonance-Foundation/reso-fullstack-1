export type Cell = string | number | null | undefined

/**
 * Spreadsheets run text that starts like a formula, so those cells get a
 * leading apostrophe.
 */
function csvCell(value: Cell) {
  if (value == null) return ""
  if (typeof value === "number") return String(value)
  const text = /^\s*[=+\-@]|^[\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** The first character tells Excel the file is UTF-8, so accents survive. */
export const toCsv = (headers: string[], rows: Cell[][]) =>
  "\uFEFF" + [headers, ...rows].map((row) => row.map(csvCell).join(",") + "\r\n").join("")
