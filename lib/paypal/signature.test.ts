import { describe, expect, it } from "vitest"
import { readSignature } from "@/lib/paypal/signature"

const headers = (certUrl: string) =>
  new Headers({
    "paypal-transmission-id": "id",
    "paypal-transmission-time": "2026-06-01T10:00:00Z",
    "paypal-transmission-sig": "sig",
    "paypal-cert-url": certUrl,
    "paypal-auth-algo": "SHA256withRSA",
  })

describe("readSignature", () => {
  it("accepts certificates from PayPal only", () => {
    expect(readSignature(headers("https://api.paypal.com/v1/certs/1"))).not.toBeNull()
    expect(readSignature(headers("https://api.sandbox.paypal.com/v1/certs/1"))).not.toBeNull()
    for (const url of [
      "http://api.paypal.com/cert",
      "https://paypal.com.evil.test/cert",
      "https://evilpaypal.com/cert",
      "not a url",
    ]) {
      expect(readSignature(headers(url))).toBeNull()
    }
  })

  it("needs every header", () => {
    const partial = headers("https://api.paypal.com/v1/certs/1")
    partial.delete("paypal-transmission-sig")
    expect(readSignature(partial)).toBeNull()
  })
})
