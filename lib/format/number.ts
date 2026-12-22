/** 1284 → "1,284" · 12900 → "12.9K" · 4200000 → "4.2M" */
export function formatCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  }
  if (Math.abs(value) >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  }
  return value.toLocaleString("en-US")
}

/** "1 donation", "12 donations" */
export const countOf = (n: number, noun: string) =>
  `${formatCompact(n)} ${noun}${n === 1 ? "" : "s"}`

/** 4231.5 → "$4,232" · 4200000 → "$4.2M" */
export function formatCurrencyCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  }
  if (Math.abs(value) >= 100_000) {
    return `$${(value / 1_000).toFixed(0)}K`
  }
  return `$${Math.round(value).toLocaleString("en-US")}`
}

/** $50.00, or CA$50.00 for other currencies. */
export const formatMoney = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount)
