import type { AuthError } from "@supabase/supabase-js"

const FALLBACK = "Something went wrong on our side. Please try again in a few minutes."

export const LINK_EXPIRED = "That link has expired or was already used."

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password do not match. Please try again.",
  email_not_confirmed:
    "Please confirm your email before logging in. Use the button below to get a new confirmation link.",
  captcha_failed: "The security check did not finish. Please try again.",
  weak_password:
    "That password is too easy to guess. Try a longer one with letters and numbers.",
  same_password: "That is already your password. Please choose a different one.",
  over_request_rate_limit: "Too many tries. Please wait a few minutes and try again.",
  over_email_send_rate_limit: "Too many tries. Please wait a few minutes and try again.",
  user_banned: "This account is turned off. Please contact us for help.",
  signup_disabled: "New accounts are closed right now. Please contact us for help.",
  email_address_invalid: "We can't send email to that address. Please use a different one.",
}

const EXPIRED_CODES = new Set([
  "otp_expired",
  "session_expired",
  "session_not_found",
  "refresh_token_not_found",
  "refresh_token_already_used",
  "user_not_found",
])

/** The emailed link, or the session it started, no longer works. */
export function isExpiredLink(error: AuthError) {
  return error.name === "AuthSessionMissingError" || EXPIRED_CODES.has(error.code ?? "")
}

/** Plain words for a sign-in problem. Anything unexpected is logged instead of shown. */
export function authErrorMessage(error: AuthError) {
  if (isExpiredLink(error)) return LINK_EXPIRED
  const message = MESSAGES[error.code ?? ""]
  if (!message) console.error("auth error", error.code, error.message)
  return message ?? FALLBACK
}

const LOGIN_NOTICES: Record<string, string> = {
  link_expired: `${LINK_EXPIRED} Choose "Forgot password?" below to get a new one.`,
}

/** Text for /login?error=. Unknown codes show nothing, so a link can't put words on the page. */
export function loginNotice(code: string | null) {
  return code && Object.hasOwn(LOGIN_NOTICES, code) ? LOGIN_NOTICES[code] : null
}
