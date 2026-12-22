import "server-only"

import { applyRefund, auditSummary } from "@/lib/donations/refund"
import { fetchPaypalPayer } from "@/lib/paypal/order-payer"
import type {
  PaypalCapture,
  PaypalDonationEvent,
  PaypalRefund,
} from "@/lib/paypal/parse-donation-event"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Donation } from "@/types/database"

type AdminClient = ReturnType<typeof createAdminClient>
type SavedDonation = Pick<
  Donation,
  "id" | "amount" | "status" | "notes" | "updated_at" | "paypal_event_id"
>

const UNIQUE_VIOLATION = "23505"

async function wasProcessed(admin: AdminClient, eventId: string) {
  const { data, error } = await admin
    .from("paypal_webhook_events")
    .select("donation_id")
    .eq("paypal_event_id", eventId)
    .maybeSingle()
  if (error) throw error
  // A row without a donation is an event an older version recorded and then
  // failed to save, so it still needs doing.
  return Boolean(data?.donation_id)
}

async function findByCapture(admin: AdminClient, captureId: string) {
  const { data, error } = await admin
    .from("donations")
    .select("id, amount, status, notes, updated_at, paypal_event_id")
    .eq("paypal_capture_id", captureId)
    .maybeSingle<SavedDonation>()
  if (error) throw error
  return data
}

/** Adds the donation once. A repeat leaves the saved row, and its status, alone. */
async function saveCapture(admin: AdminClient, capture: PaypalCapture) {
  const saved = await findByCapture(admin, capture.captureId)
  if (saved) return saved

  const payer =
    !capture.payerEmail && capture.orderId ? await fetchPaypalPayer(capture.orderId) : null
  const { error } = await admin.from("donations").insert({
    chapter_id: null,
    amount: capture.amount,
    currency: capture.currency,
    net_amount: capture.netAmount,
    fee_amount: capture.feeAmount,
    status: capture.status,
    source: "paypal_webhook",
    paypal_capture_id: capture.captureId,
    paypal_event_id: capture.eventId,
    payer_email: capture.payerEmail ?? payer?.payerEmail ?? null,
    payer_name: capture.payerName ?? payer?.payerName ?? null,
    donated_at: capture.occurredAt,
    raw_payload: capture.rawPayload,
  })
  if (error && error.code !== UNIQUE_VIOLATION) throw error
  return findByCapture(admin, capture.captureId)
}

async function saveRefund(admin: AdminClient, refund: PaypalRefund) {
  const donation = await findByCapture(admin, refund.captureId)
  if (!donation) return null

  // Matching updated_at keeps two refunds arriving together from erasing each
  // other's note. The loser fails here and PayPal sends it again.
  const { data, error } = await admin
    .from("donations")
    .update(applyRefund(donation, refund))
    .eq("id", donation.id)
    .eq("updated_at", donation.updated_at)
    .select("id")
  if (error) throw error
  if (!data.length) throw new Error(`Donation ${donation.id} changed during the refund`)
  return donation
}

async function logOnce(admin: AdminClient, event: PaypalDonationEvent, donation: SavedDonation) {
  const { data: logged, error: readError } = await admin
    .from("audit_logs")
    .select("id")
    .eq("entity_id", donation.id)
    .contains("metadata", { paypal_event_id: event.eventId })
    .limit(1)
  if (readError) throw readError
  if (logged.length) return

  const { error } = await admin.from("audit_logs").insert({
    actor_user_id: null,
    action: event.auditAction,
    entity_type: "donation",
    entity_id: donation.id,
    chapter_id: null,
    summary: auditSummary(event, Number(donation.amount)),
    metadata: { paypal_capture_id: event.captureId, paypal_event_id: event.eventId },
  })
  if (error) throw error
}

/**
 * Saves a PayPal event. Every step can be repeated, and the event is marked
 * done last, so when anything fails PayPal's next attempt finishes the job.
 */
export async function processPaypalDonationEvent(
  event: PaypalDonationEvent
): Promise<"saved" | "duplicate" | "donation_not_found"> {
  const admin = createAdminClient()
  if (await wasProcessed(admin, event.eventId)) return "duplicate"

  const donation =
    event.status === "completed"
      ? await saveCapture(admin, event)
      : await saveRefund(admin, event)
  if (!donation) return "donation_not_found"

  const isRepeatOfSavedGift =
    event.status === "completed" && donation.paypal_event_id !== event.eventId
  if (!isRepeatOfSavedGift) await logOnce(admin, event, donation)

  const { error } = await admin.from("paypal_webhook_events").upsert({
    paypal_event_id: event.eventId,
    event_type: event.eventType,
    donation_id: donation.id,
  })
  if (error) throw error
  return isRepeatOfSavedGift ? "duplicate" : "saved"
}
