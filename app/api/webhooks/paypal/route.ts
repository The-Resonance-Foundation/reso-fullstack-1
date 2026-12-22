import { NextResponse } from "next/server"
import { processPaypalDonationEvent } from "@/lib/donations/process-paypal-event"
import {
  isPaypalDonationEventType,
  parsePaypalDonationEvent,
} from "@/lib/paypal/parse-donation-event"
import { isFromPaypal } from "@/lib/paypal/verify-webhook"

const MAX_BODY_BYTES = 256 * 1024

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status })

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * PayPal repeats an event for about three days until it gets a 2xx, so
 * anything we couldn't save must answer with an error.
 */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return refuse("Too large.", 413)
  }
  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) return refuse("Too large.", 413)

  const event = parseJson(rawBody) as { id?: unknown; event_type?: unknown } | null
  if (!event || typeof event.event_type !== "string") return refuse("Not a PayPal event.", 400)

  try {
    if (!(await isFromPaypal(rawBody, request.headers))) return refuse("Invalid signature.", 401)
    if (!isPaypalDonationEventType(event.event_type)) {
      return NextResponse.json({ received: true, skipped: true })
    }

    const parsed = parsePaypalDonationEvent(event)
    if (!parsed) {
      console.error("PayPal event could not be read", event.event_type, event.id)
      return refuse("Unreadable event.", 422)
    }

    const outcome = await processPaypalDonationEvent(parsed)
    if (outcome === "donation_not_found") {
      console.error("PayPal refund for a donation we don't have", parsed.captureId)
      return refuse("Donation not found yet.", 409)
    }
    return NextResponse.json({ received: true, duplicate: outcome === "duplicate" })
  } catch (error) {
    console.error("PayPal event failed", event.id, error)
    return refuse("Could not process the event.", 500)
  }
}
