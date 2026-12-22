import { z } from "zod"
import { MAX_UPLOAD_BYTES, contentTypeOf, isUploadPath } from "@/lib/resources/files"
import { RESOURCE_STORAGE_TYPES } from "@/types/enums"

const target = {
  chapterId: z.uuid({ error: "Please select a chapter." }),
  studentId: z.uuid({ error: "Please select a student." }).optional(),
}

export const uploadSchema = z.object({
  ...target,
  fileName: z.string({ error: "Choose a file to upload." }).refine(contentTypeOf, {
    error:
      "That kind of file isn't supported. Upload a PDF, picture, audio or video clip, MusicXML score, text file or Office document.",
  }),
  fileSize: z.coerce
    .number({ error: "Choose a file to upload." })
    .min(1, { error: "That file is empty. Choose another one." })
    .max(MAX_UPLOAD_BYTES, { error: "That file is too large. The limit is 25 MB." }),
})

export const resourceSchema = z
  .object({
    ...target,
    title: z
      .string({ error: "Enter a title." })
      .trim()
      .min(2, { error: "Enter a title." })
      .max(200, { error: "Please keep the title under 200 characters." }),
    description: z
      .string()
      .trim()
      .max(2000, { error: "Please keep the description under 2,000 characters." })
      .optional(),
    storageType: z.enum(RESOURCE_STORAGE_TYPES, { error: "Choose a link or a file." }),
    url: z
      .url({
        protocol: /^https?$/,
        error: "Enter a full web address that starts with https://",
      })
      .optional(),
    storagePath: z.string().optional(),
  })
  .refine((r) => r.storageType === "supabase" || r.url, {
    path: ["url"],
    error: "Enter the web address to share.",
  })
  .refine(
    (r) => r.storageType !== "supabase" || isUploadPath(r.storagePath ?? "", r.chapterId),
    { path: ["file"], error: "Choose a file to upload." }
  )
