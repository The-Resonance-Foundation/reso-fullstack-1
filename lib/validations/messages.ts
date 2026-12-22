import { z } from "zod"

export const MESSAGE_MAX_LENGTH = 4000
const ANNOUNCEMENT_TITLE_MAX_LENGTH = 120
const ANNOUNCEMENT_BODY_MAX_LENGTH = 5000

/** Forms send each new line as two characters; count and save it as one. */
const singleLineBreaks = (text: string) => text.replaceAll("\r\n", "\n")

const messageBody = z
  .string()
  .overwrite(singleLineBreaks)
  .trim()
  .min(1, { error: "Write a message first." })
  .max(MESSAGE_MAX_LENGTH, { error: "Keep messages under 4,000 characters." })

export const messageSchema = z.object({
  conversationId: z.uuid({ error: "We couldn't find this conversation." }),
  body: messageBody,
})

export const startConversationSchema = z.object({
  recipientId: z.uuid({ error: "Choose who to write to." }),
  body: messageBody,
})

const announcementText = {
  title: z
    .string()
    .trim()
    .min(2, { error: "Give the announcement a title." })
    .max(ANNOUNCEMENT_TITLE_MAX_LENGTH, { error: "Keep the title under 120 characters." }),
  body: z
    .string()
    .overwrite(singleLineBreaks)
    .trim()
    .min(2, { error: "Write the announcement." })
    .max(ANNOUNCEMENT_BODY_MAX_LENGTH, {
      error: "Keep the announcement under 5,000 characters.",
    }),
}

export const announcementSchema = z.object({
  /** Left out for an announcement to everyone. */
  chapterId: z.uuid({ error: "Choose who should get this." }).optional(),
  ...announcementText,
})

export const announcementEditSchema = z.object({
  id: z.uuid({ error: "We couldn't find this announcement." }),
  ...announcementText,
})
