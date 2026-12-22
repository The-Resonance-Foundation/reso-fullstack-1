import { toCents } from "@/lib/donations/money"
import { formatDate } from "@/lib/format/date"
import type { PaypalDonationEvent, PaypalRefund } from "@/lib/paypal/parse-donation-event"
import type { Donation } from "@/types/database"
import { formatMoney } from "@/lib/format/number"

type RefundTarget = Pick<Donation, "amount" | "status" | "notes">

const isFullRefund = (donation: RefundTarget, refund: PaypalRefund) =>
  toCents(refund.totalRefunded) >= toCents(Number(donation.amount))

/**
 * The donation after a refund. A partial refund leaves it completed with a
 * note, and a donation already given back stays that way whatever arrives late.
 */
export function applyRefund(
  donation: RefundTarget,
  refund: PaypalRefund
): Pick<Donation, "status" | "notes"> {
  const status =
    donation.status === "completed" && isFullRefund(donation, refund)
      ? refund.status
      : donation.status
  if (donation.notes?.includes(refund.refundId)) return { status, notes: donation.notes }

  const verb = refund.status === "refunded" ? "refunded" : "reversed by PayPal"
  const line = `${formatMoney(refund.amount, refund.currency)} ${verb} on ${formatDate(refund.occurredAt)} (${refund.refundId})`
  return { status, notes: [donation.notes, line].filter(Boolean).join("\n") }
}

export function auditSummary(event: PaypalDonationEvent, donationAmount: number) {
  const amount = formatMoney(event.amount, event.currency)
  if (event.status === "completed") return `PayPal donation of ${amount}`

  const kind = event.status === "refunded" ? "refund" : "reversal"
  const gift = formatMoney(donationAmount, event.currency)
  return toCents(event.totalRefunded) >= toCents(donationAmount)
    ? `PayPal ${kind} of ${amount}. The ${gift} donation is now fully returned.`
    : `Partial PayPal ${kind} of ${amount} on a ${gift} donation`
}
