"use server"

import { randomUUID } from "crypto"
import { z } from "zod"
import type { ActionState } from "@/lib/actions/state"
import { canManageDonations } from "@/lib/auth/permissions"
import { getProfile, verifySession } from "@/lib/auth/session"
import { revalidateAdminPaths } from "@/lib/portal/revalidate"
import { createAdminClient } from "@/lib/supabase/admin"
import { manualDonationSchema } from "@/lib/validations/donations"
import { noonOn } from "@/lib/validations/past-date"
import { formatMoney } from "@/lib/format/number"

export async function recordManualDonation(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  if (!(await canManageDonations())) {
    return { message: "Only board members can record donations." }
  }
  const parsed = manualDonationSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors }

  const gift = parsed.data
  const admin = createAdminClient()
  const { data: donation, error } = await admin
    .from("donations")
    .insert({
      chapter_id: null,
      amount: gift.amount,
      currency: gift.currency,
      net_amount: gift.amount,
      status: "completed",
      source: "manual",
      paypal_capture_id: `manual:${randomUUID()}`,
      payer_email: gift.payerEmail || null,
      payer_name: gift.payerName || null,
      donated_at: noonOn(gift.donatedAt)!.toISOString(),
      notes: gift.notes || null,
      recorded_by: user.id,
    })
    .select("id")
    .single()
  if (error) {
    console.error("recordManualDonation", error.message)
    return { message: "The donation was not saved. Please try again." }
  }

  const profile = await getProfile()
  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    action: "donation_manual",
    entity_type: "donation",
    entity_id: donation.id,
    chapter_id: null,
    summary: `Manual donation of ${formatMoney(gift.amount, gift.currency)} recorded by ${profile?.full_name ?? "a board member"}`,
    metadata: { donation_id: donation.id, source: "manual" },
  })
  if (auditError) console.error("recordManualDonation audit", auditError.message)

  revalidateAdminPaths()
  return { success: true, message: "Donation recorded." }
}
