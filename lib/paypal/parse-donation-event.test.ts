import { describe, expect, it } from "vitest"
import capture from "@/lib/paypal/fixtures/capture-completed.json"
import fullRefund from "@/lib/paypal/fixtures/refund-full.json"
import partialRefund from "@/lib/paypal/fixtures/refund-partial.json"
import reversal from "@/lib/paypal/fixtures/reversal.json"
import { parsePaypalDonationEvent } from "@/lib/paypal/parse-donation-event"

describe("parsePaypalDonationEvent", () => {
  it("reads a donation", () => {
    expect(parsePaypalDonationEvent(capture)).toMatchObject({
      eventId: "WH-CAPTURE-1",
      status: "completed",
      captureId: "CAPTURE1",
      amount: 50,
      currency: "USD",
      netAmount: 48.51,
      feeAmount: 1.49,
      orderId: "ORDER1",
      payerEmail: null,
      rawPayload: capture.resource,
    })
  })

  it("dates a donation by when it was made, not last changed", () => {
    expect(parsePaypalDonationEvent(capture)?.occurredAt).toBe("2026-06-01T10:00:00Z")
  })

  it("reads the donor when PayPal includes one", () => {
    const payer = { email_address: "pat@example.com", name: { given_name: "Pat", surname: "Lee" } }
    expect(
      parsePaypalDonationEvent({ ...capture, resource: { ...capture.resource, payer } })
    ).toMatchObject({ payerEmail: "pat@example.com", payerName: "Pat Lee" })
  })

  it.each([
    ["full refund", fullRefund, "refunded", "REFUND1", 50],
    ["partial refund", partialRefund, "refunded", "REFUND2", 20],
    ["reversal", reversal, "reversed", "REVERSAL1", 50],
  ])("ties a %s to the original donation", (_name, event, status, refundId, totalRefunded) => {
    expect(parsePaypalDonationEvent(event)).toMatchObject({
      status,
      refundId,
      totalRefunded,
      captureId: "CAPTURE1",
    })
  })

  it("won't guess which donation a refund belongs to", () => {
    const resource = { ...fullRefund.resource, links: [] }
    expect(parsePaypalDonationEvent({ ...fullRefund, resource })).toBeNull()
  })

  it("refuses other events and broken amounts", () => {
    expect(parsePaypalDonationEvent({ ...capture, event_type: "CHECKOUT.ORDER.APPROVED" })).toBeNull()
    for (const value of ["0.00", "-5.00", "lots"]) {
      const resource = { ...capture.resource, amount: { currency_code: "USD", value } }
      expect(parsePaypalDonationEvent({ ...capture, resource })).toBeNull()
    }
  })
})
