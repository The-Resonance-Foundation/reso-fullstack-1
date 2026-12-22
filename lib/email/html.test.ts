import { describe, expect, it } from "vitest"
import { html } from "./html"

describe("html", () => {
  it("escapes everything interpolated", () => {
    expect(html`<p>${'<a href="https://evil.test">Hi</a>'}</p>`.value).toBe(
      "<p>&lt;a href=&quot;https://evil.test&quot;&gt;Hi&lt;/a&gt;</p>"
    )
  })

  it("keeps nested markup and skips empty parts", () => {
    const place = null
    expect(html`${html`<b>${"A & B"}</b>`}${place && html`<i>${place}</i>`}${[html`<u>1</u>`]}`.value).toBe(
      "<b>A &amp; B</b><u>1</u>"
    )
  })
})
