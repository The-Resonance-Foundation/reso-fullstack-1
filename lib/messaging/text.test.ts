import { describe, expect, it } from "vitest"
import { shouldEmailAbout } from "@/lib/messaging/email-throttle"
import { messagePreview, splitLinks } from "@/lib/messaging/text"

describe("messagePreview", () => {
  it("fits several lines on one and shortens", () => {
    expect(messagePreview("Hi\n\nthere")).toBe("Hi there")
    expect(messagePreview("a".repeat(100), 80)).toBe(`${"a".repeat(80)}…`)
  })
})

describe("splitLinks", () => {
  it("finds web addresses and leaves the punctuation out", () => {
    expect(splitLinks("See https://example.com/a?b=1. Thanks")).toEqual([
      { text: "See " },
      { text: "https://example.com/a?b=1", href: "https://example.com/a?b=1" },
      { text: ". Thanks" },
    ])
  })

  it("links nothing but http and https", () => {
    for (const text of ["javascript:alert(1)", "data:text/html,x", "ftp://a.b", "http://"]) {
      expect(splitLinks(text)).toEqual([{ text }])
    }
  })
})

describe("shouldEmailAbout", () => {
  const now = Date.parse("2026-01-05T18:00:00Z")
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()

  it("emails the first message", () => {
    expect(shouldEmailAbout([], now)).toBe(true)
  })

  it("stays quiet while a recent one is unread", () => {
    expect(shouldEmailAbout([{ created_at: ago(4), read_at: null }], now)).toBe(false)
    expect(shouldEmailAbout([{ created_at: ago(11), read_at: null }], now)).toBe(true)
  })

  it("stays quiet while they are reading", () => {
    expect(shouldEmailAbout([{ created_at: ago(60), read_at: ago(1) }], now)).toBe(false)
    expect(shouldEmailAbout([{ created_at: ago(8), read_at: ago(7) }], now)).toBe(true)
  })
})
