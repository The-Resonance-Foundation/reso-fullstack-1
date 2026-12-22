"use server"

import type { ActionState } from "@/lib/actions/state"
import { verifyCaptchaToken } from "@/lib/auth/verify-captcha"
import { siteConfig } from "@/lib/config/site"
import { sendEmail } from "@/lib/email/send"
import { buildSiteForm } from "@/lib/site-forms"

/** Emails a public form (contact, chapter, camp, newsletter) to the team inbox. */
export async function sendSiteForm(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const built = buildSiteForm(formData)
  if ("error" in built) return { success: false, message: built.error }

  if (!(await verifyCaptchaToken(String(formData.get("captchaToken") ?? "")))) {
    return { success: false, message: "The spam check did not finish. Please try again." }
  }

  const { address } = siteConfig.links.email
  try {
    const result = await sendEmail({ to: address, ...built, mirrorToPersonal: false })
    if (result.sent) return { success: true, message: "" }
    console.error("sendSiteForm", result.reason)
  } catch (error) {
    console.error("sendSiteForm", error)
  }
  return { success: false, message: `We could not send that. Please email ${address} instead.` }
}
