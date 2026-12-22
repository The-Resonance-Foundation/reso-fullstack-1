import "server-only"

const SECRET = process.env.TURNSTILE_SECRET_KEY
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

/**
 * Verifies a Cloudflare Turnstile token for actions that send email through
 * the admin client, which Supabase's own CAPTCHA check does not cover.
 *
 * With no keys set the check is off. In production, a site key without its
 * secret is a mistake that would silently leave the forms open, so it refuses.
 */
export async function verifyCaptchaToken(token: string | undefined) {
  if (!SECRET) {
    const misconfigured =
      process.env.NODE_ENV === "production" &&
      Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
    if (misconfigured) {
      console.error("TURNSTILE_SECRET_KEY is missing, so every form is being refused")
    }
    return !misconfigured
  }

  if (!token) return false
  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: SECRET, response: token }),
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: boolean }
    return Boolean(data.success)
  } catch (error) {
    console.error("captcha check failed", error)
    return false
  }
}
