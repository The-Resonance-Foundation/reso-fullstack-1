/**
 * Where to go after signing in. Accepts only a path on this site, so a crafted
 * link can't send someone elsewhere once they are signed in.
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next) return fallback
  try {
    const base = "https://site.invalid"
    const url = new URL(next, base)
    const path = url.pathname + url.search + url.hash
    // "/.//evil.test" stays on this origin but becomes "//evil.test" as a path.
    if (!next.startsWith("/") || url.origin !== base || path.startsWith("//")) return fallback
    return path
  } catch {
    return fallback
  }
}
