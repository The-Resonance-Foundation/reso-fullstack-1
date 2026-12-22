import { z } from "zod"
import type { ActionState } from "@/lib/actions/state"

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Please enter a valid email." }))

const passwordField = z
  .string()
  .min(8, { error: "Password must be at least 8 characters." })
  .max(72, { error: "Password must be 72 characters or fewer." })

/** Checkbox posts "on" when checked; anything else means no agreement. */
const consentField = z.literal("on", {
  error: "Please agree to the Terms of Service and Privacy Policy.",
})

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: "Password is required." }),
})

export const emailOnlySchema = z.object({ email: emailField })

export const staffSignupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: "Name must be at least 2 characters." })
    .max(100, { error: "Name must be 100 characters or fewer." }),
  email: emailField,
  password: passwordField,
  phone: z
    .string()
    .trim()
    .max(30, { error: "Phone number must be 30 characters or fewer." })
    .optional(),
  consent: consentField,
})

export const parentSignupSchema = staffSignupSchema.extend({
  chapterId: z.uuid({ error: "Please select a chapter." }),
})

export const setPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  })

/** What the buttons on emailed sign-in links post. */
export const emailLinkSchema = z.object({
  tokenHash: z.string().min(1),
  type: z.enum(["magiclink", "recovery", "signup", "invite", "email", "email_change"]),
  next: z.string().optional(),
})

export type EmailLinkType = z.infer<typeof emailLinkSchema>["type"]

export type AuthFormState =
  | (NonNullable<ActionState> & {
      email?: string
      /** The password was right but the email address is not confirmed yet. */
      needsConfirmation?: boolean
      /** The emailed link no longer works, so the form offers a new one. */
      linkExpired?: boolean
    })
  | undefined

export type SignupType = "parent" | "staff"
