import { describe, expect, it } from "vitest"
import { auditLogNoteSchema } from "@/lib/validations/audit-logs"
import { announcementSchema, messageSchema } from "@/lib/validations/messages"

const id = "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db"

describe("messageSchema", () => {
  it("needs some text", () => {
    expect(messageSchema.safeParse({ conversationId: id, body: "Hello" }).success).toBe(true)
    expect(messageSchema.safeParse({ conversationId: id, body: "  " }).success).toBe(false)
  })

  it("counts and saves a new line as one character", () => {
    const body = "a\r\n".repeat(1999) + "b"
    expect(messageSchema.parse({ conversationId: id, body }).body).toBe("a\n".repeat(1999) + "b")
  })
})

describe("announcementSchema", () => {
  it("accepts an announcement for one chapter", () => {
    const announcement = {
      chapterId: id,
      title: "Recital reminder",
      body: "Dress rehearsal is Friday at 5pm.",
    }
    expect(announcementSchema.safeParse(announcement).success).toBe(true)
  })
})

describe("auditLogNoteSchema", () => {
  it("needs more than a word", () => {
    expect(auditLogNoteSchema.safeParse({ summary: "Reviewed the Q2 donations." }).success).toBe(
      true
    )
    expect(auditLogNoteSchema.safeParse({ summary: "ok" }).success).toBe(false)
  })
})
