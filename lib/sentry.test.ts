import { describe, expect, it } from "vitest"
import { scrubEvent, scrubText } from "./sentry"

describe("scrubText", () => {
  it.each([
    ["https://site.test/auth/confirm?token_hash=abc&type=recovery", "https://site.test/auth/confirm"],
    ["/login#access_token=abc&refresh_token=def", "/login"],
    ["/dashboard?tab=1&token=abc", "/dashboard?tab=1&token=[removed]"],
    ["no account for pat.parent+x@mail.example.org today", "no account for [email] today"],
    ["/x?to=pat%40example.org", "/x?to=[email]"],
    ["node_modules/@sentry/nextjs and next@16.2.9", "node_modules/@sentry/nextjs and next@16.2.9"],
  ])("cleans %s", (text, clean) => {
    expect(scrubText(text)).toBe(clean)
  })
})

describe("scrubEvent", () => {
  it("drops form contents and cookies and cleans what is left", () => {
    const event = scrubEvent({
      request: {
        method: "POST",
        url: "https://site.test/login?next=/dashboard",
        data: "password=hunter2",
        cookies: { session: "abc" },
        headers: { cookie: "session=abc", "user-agent": "Firefox" },
      },
      exception: { values: [{ type: "Error", value: "failed for a@b.org" }] },
      breadcrumbs: [{ data: { from: "/", to: "/auth/confirm#access_token=abc" } }],
    })

    expect(event.request).toEqual({
      method: "POST",
      url: "https://site.test/login",
      headers: { "user-agent": "Firefox" },
    })
    expect(event.exception?.values?.[0]).toEqual({ type: "Error", value: "failed for [email]" })
    expect(event.breadcrumbs?.[0].data).toEqual({ from: "/", to: "/auth/confirm" })
  })
})
