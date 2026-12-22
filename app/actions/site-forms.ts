"use server"

import { verifyCaptchaToken } from "@/lib/auth/verify-captcha"
import { siteConfig } from "@/lib/config/site"
import { sendEmail } from "@/lib/email/applicant-rejection"
import { buildSiteForm } from "@/lib/site-forms"

export type SiteFormState = { ok: boolean; message: string } | undefined

/** Emails a public form (contact, chapter, camp, newsletter) to the team inbox. */
export async function sendSiteForm(
  _prev: SiteFormState,
  formData: FormData
): Promise<SiteFormState> {
  const built = buildSiteForm(formData)
  if ("error" in built) return { ok: false, message: built.error }

  if (!(await verifyCaptchaToken(String(formData.get("captchaToken") ?? "")))) {
    return { ok: false, message: "The spam check did not finish. Please try again." }
  }

  const { address } = siteConfig.links.email
  try {
    const result = await sendEmail({ to: address, ...built, mirrorToPersonal: false })
    if (result.sent) return { ok: true, message: "" }
    console.error("sendSiteForm", result.reason)
  } catch (error) {
    console.error("sendSiteForm", error)
  }
  return { ok: false, message: `We could not send that. Please email ${address} instead.` }
}
