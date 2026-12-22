import { describe, expect, it, vi } from "vitest"
import { sendTutorAssignmentEmails } from "@/lib/email/students"
import { deliver } from "@/lib/email/send"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/email/send", () => ({ deliver: vi.fn(), sendEmail: vi.fn() }))

describe("tutor assignment emails", () => {
  it("shows names as text, never as markup", async () => {
    await sendTutorAssignmentEmails({
      tutorEmail: "tutor@example.com",
      tutorName: "<img src=x>",
      parentEmail: "parent@example.com",
      studentName: '<a href="https://evil.test">Sam</a>',
    })
    const sent = vi.mocked(deliver).mock.calls.map((call) => call[2].value).join("")
    expect(sent).not.toContain("evil.test\">")
    expect(sent).not.toContain("<img")
    expect(sent).toContain("&lt;a href=&quot;https://evil.test&quot;&gt;Sam&lt;/a&gt;")
  })
})
