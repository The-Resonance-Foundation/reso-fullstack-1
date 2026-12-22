import { describe, expect, it } from "vitest"
import { buildSiteForm } from "@/lib/site-forms"

function form(values: Record<string, string | string[]>) {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const item of [value].flat()) data.append(name, item)
  }
  return data
}

const contact = {
  form: "contact",
  Name: "Sam",
  Email: "sam@example.com",
  Topic: "Region clinics",
  Message: "Line one\nLine two",
}

describe("buildSiteForm", () => {
  it("builds an email that replies to the sender", () => {
    expect(buildSiteForm(form(contact))).toMatchObject({
      subject: "Website message: Region clinics",
      replyTo: "sam@example.com",
      html: { value: expect.stringContaining("Line one<br/>Line two") },
    })
  })

  it("escapes HTML and ignores fields the form does not have", () => {
    const built = buildSiteForm(form({ ...contact, Name: "<b>x</b>", Extra: "nope" }))
    expect(built).toMatchObject({
      html: { value: expect.stringContaining("&lt;b&gt;x&lt;/b&gt;") },
    })
    expect(JSON.stringify(built)).not.toContain("nope")
  })

  it("joins ticked boxes", () => {
    const built = buildSiteForm(
      form({
        form: "camp",
        School: "Test High",
        Name: "Sam",
        Role: "Student leader",
        Email: "sam@example.com",
        "Estimated students": "12",
        "Leadership roles": ["Drum majors", "Section leaders"],
      })
    )
    expect(built).toMatchObject({
      html: { value: expect.stringContaining("Drum majors, Section leaders") },
    })
  })

  it("refuses a reply address that could add email headers", () => {
    for (const Email of ["a@example.com\r\nBcc: b@example.com", "a@example.com, b@example.com"]) {
      expect(buildSiteForm(form({ ...contact, Email }))).toHaveProperty("error")
    }
  })

  it("rejects missing fields, bad emails and unknown forms", () => {
    expect(buildSiteForm(form({ ...contact, Message: " " }))).toEqual({
      error: "Please fill in: Message.",
    })
    expect(buildSiteForm(form({ form: "newsletter", Email: "nope" }))).toEqual({
      error: "Please enter a valid email address.",
    })
    expect(buildSiteForm(form({ form: "constructor" }))).toHaveProperty("error")
  })
})
