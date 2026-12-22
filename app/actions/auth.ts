"use server"

import { redirect } from "next/navigation"
import { after } from "next/server"
import { resendConfirmation, sendPasswordReset, sendSignupEmail } from "@/lib/auth/account-emails"
import { LINK_EXPIRED, authErrorMessage, isExpiredLink } from "@/lib/auth/error-messages"
import { safeNext } from "@/lib/auth/safe-next"
import { verifyCaptchaToken } from "@/lib/auth/verify-captcha"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import {
  emailLinkSchema,
  emailOnlySchema,
  loginSchema,
  parentSignupSchema,
  setPasswordSchema,
  staffSignupSchema,
  type AuthFormState,
} from "@/lib/validations/auth"

const CAPTCHA_FAILED = "The security check did not finish. Please try again."

function captchaTokenFrom(formData: FormData) {
  return String(formData.get("captchaToken") ?? "") || undefined
}

async function isActiveChapter(chapterId: string) {
  const supabase = await getServerClientOrThrow()
  const { data } = await supabase
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("status", "active")
    .maybeSingle()

  return Boolean(data)
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const validated = loginSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const { email, password } = validated.data
  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: captchaTokenFrom(formData) },
  })

  if (error) {
    return {
      message: authErrorMessage(error),
      needsConfirmation: error.code === "email_not_confirmed",
      email,
    }
  }

  redirect(safeNext(String(formData.get("next") ?? "")))
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = emailOnlySchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }
  if (!(await verifyCaptchaToken(captchaTokenFrom(formData)))) {
    return { message: CAPTCHA_FAILED }
  }

  after(() => sendPasswordReset(validated.data.email))
  return {
    success: true,
    message: "If that email has an account, a link to choose a new password is on its way.",
  }
}

export async function resendSignupConfirmation(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = emailOnlySchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { message: "Please enter a valid email." }
  }
  if (!(await verifyCaptchaToken(captchaTokenFrom(formData)))) {
    return { message: CAPTCHA_FAILED }
  }

  after(() => resendConfirmation(validated.data.email))
  return {
    success: true,
    message: "If that account still needs confirming, a new link is on its way.",
  }
}

export async function signupParent(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = parentSignupSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const { fullName, phone, chapterId, ...credentials } = validated.data
  if (!(await isActiveChapter(chapterId))) {
    return { errors: { chapterId: ["That chapter is not open. Please pick another one."] } }
  }

  // The database trigger handle_new_user reads this and grants the parent role.
  return createAccount(credentials, captchaTokenFrom(formData), {
    full_name: fullName,
    phone: phone || undefined,
    chapter_id: chapterId,
    signup_type: "parent",
  })
}

export async function signupStaff(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = staffSignupSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const { fullName, phone, ...credentials } = validated.data
  return createAccount(credentials, captchaTokenFrom(formData), {
    full_name: fullName,
    phone: phone || undefined,
    signup_type: "staff",
  })
}

async function createAccount(
  { email, password }: { email: string; password: string },
  captchaToken: string | undefined,
  metadata: Record<string, string | undefined>
): Promise<AuthFormState> {
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { captchaToken, data: metadata },
  })

  // An address that already has an account gets the same answer as a new one;
  // the email it receives explains.
  if (error && error.code !== "user_already_exists") {
    return { message: authErrorMessage(error) }
  }
  // Only when email confirmation is turned off in Supabase.
  if (data.session) redirect("/dashboard")

  after(() => sendSignupEmail(email))
  return {
    success: true,
    message: `Almost done. We sent an email to ${email}. Open it to finish.`,
    email,
  }
}

/** The button on /auth/confirm: uses up an emailed link and signs its owner in. */
export async function openEmailLink(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const link = emailLinkSchema.safeParse(Object.fromEntries(formData))
  if (!link.success) return { message: LINK_EXPIRED, linkExpired: true }

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.auth.verifyOtp({
    type: link.data.type,
    token_hash: link.data.tokenHash,
  })
  if (error) {
    return { message: authErrorMessage(error), linkExpired: isExpiredLink(error) }
  }

  redirect(safeNext(link.data.next, "/set-password"))
}

export async function logout() {
  const supabase = await getServerClientOrThrow()
  await supabase.auth.signOut()
  redirect("/login")
}

export async function setPassword(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validated = setPasswordSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.auth.updateUser({ password: validated.data.password })
  if (error) {
    return { message: authErrorMessage(error), linkExpired: isExpiredLink(error) }
  }

  const { error: signOutError } = await supabase.auth.signOut({ scope: "others" })
  if (signOutError) console.error("other sessions stayed signed in", signOutError.message)

  redirect("/dashboard")
}
