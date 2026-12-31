/** Where addresses hold record ids, sign-in links or other private details. */
const PRIVATE = /^\/(dashboard|auth|login|signup|forgot-password|set-password)(\/|$)/

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE.test(pathname)
}
