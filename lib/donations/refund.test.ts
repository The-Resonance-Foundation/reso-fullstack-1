import { describe, expect, it } from "vitest"
import { applyRefund, auditSummary } from "@/lib/donations/refund"
import capture from "@/lib/paypal/fixtures/capture-completed.json"
import fullRefund from "@/lib/paypal/fixtures/refund-full.json"
import partialRefund from "@/lib/paypal/fixtures/refund-partial.json"
import reversal from "@/lib/paypal/fixtures/reversal.json"
import { parsePaypalDonationEvent, type PaypalRefund } from "@/lib/paypal/parse-donation-event"

const refundFrom = (event: unknown) => parsePaypalDonationEvent(event) as PaypalRefund
const gift = { amount: 50, status: "completed" as const, notes: null }

describe("applyRefund", () => {
  it("marks a full refund and a reversal", () => {
    expect(applyRefund(gift, refundFrom(fullRefund)).status).toBe("refunded")
    expect(applyRefund(gift, refundFrom(reversal)).status).toBe("reversed")
  })

  it("keeps a partly refunded donation, with a note", () => {
    expect(applyRefund({ ...gift, notes: "Gala table" }, refundFrom(partialRefund))).toEqual({
      status: "completed",
      notes: "Gala table\n$20.00 refunded on Jun 10, 2026 (REFUND2)",
    })
  })

  it("counts earlier refunds toward the total", () => {
    const rest = { ...refundFrom(partialRefund), refundId: "REFUND3", amount: 30, totalRefunded: 50 }
    expect(applyRefund(gift, rest).status).toBe("refunded")
  })

  it("never brings back a donation that was returned", () => {
    const returned = { ...gift, status: "refunded" as const }
    expect(applyRefund(returned, refundFrom(partialRefund)).status).toBe("refunded")
    expect(applyRefund(returned, refundFrom(reversal)).status).toBe("refunded")
  })

  it("changes nothing when the same refund comes twice", () => {
    const once = applyRefund(gift, refundFrom(partialRefund))
    expect(applyRefund({ ...gift, ...once }, refundFrom(partialRefund))).toEqual(once)
  })
})

describe("auditSummary", () => {
  it("says what happened", () => {
    expect(auditSummary(parsePaypalDonationEvent(capture)!, 50)).toBe("PayPal donation of $50.00")
    expect(auditSummary(refundFrom(partialRefund), 50)).toBe(
      "Partial PayPal refund of $20.00 on a $50.00 donation"
    )
    expect(auditSummary(refundFrom(reversal), 50)).toContain("fully returned")
  })
})
