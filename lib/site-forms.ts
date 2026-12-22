import { z } from "zod"
import { html, type SafeHtml } from "@/lib/email/html"
import { emailLayout } from "@/lib/email/layout"

type FieldRule = { name: string; required?: boolean }

const req = (name: string): FieldRule => ({ name, required: true })
const opt = (name: string): FieldRule => ({ name })

/** Every public form that emails the team, with the only fields it accepts. */
const forms = {
  contact: {
    subject: "Website message",
    fields: [req("Name"), req("Email"), req("Topic"), req("Message")],
  },
  chapter: {
    subject: "New chapter application",
    fields: [
      req("Name"),
      req("Email"),
      req("High school"),
      req("City"),
      opt("Faculty sponsor"),
      req("Why start a chapter"),
    ],
  },
  camp: {
    subject: "Lead To Succeed early sign-up",
    fields: [
      req("School"),
      req("Name"),
      req("Role"),
      req("Email"),
      opt("Phone"),
      req("Estimated students"),
      opt("Leadership roles"),
      opt("Notes"),
    ],
  },
  newsletter: { subject: "Newsletter sign-up", fields: [req("Email")] },
} satisfies Record<string, { subject: string; fields: FieldRule[] }>

export type SiteFormKind = keyof typeof forms

const MAX_LENGTH = 5000

type BuiltForm = { subject: string; html: SafeHtml; replyTo: string } | { error: string }

/** Turns a submitted public form into the email the team receives. */
export function buildSiteForm(formData: FormData): BuiltForm {
  const kind = String(formData.get("form"))
  if (!Object.hasOwn(forms, kind)) return { error: "That form is not available." }
  const form = forms[kind as SiteFormKind]

  const rows: [string, string][] = []
  for (const { name, required } of form.fields as FieldRule[]) {
    const value = formData.getAll(name).map(String).join(", ").trim()
    if (required && !value) return { error: `Please fill in: ${name}.` }
    if (value.length > MAX_LENGTH) return { error: `Please shorten: ${name}.` }
    if (value) rows.push([name, value])
  }

  const values = Object.fromEntries(rows)
  if (!z.string().email().safeParse(values.Email).success) {
    return { error: "Please enter a valid email address." }
  }

  const detail = (values.Topic ?? values.School ?? values["High school"] ?? "")
    .replace(/\s+/g, " ")
    .slice(0, 120)
  return {
    subject: detail ? `${form.subject}: ${detail}` : form.subject,
    replyTo: values.Email,
    html: emailLayout({ body: html`${rows.map(fieldRow)}` }),
  }
}

function fieldRow([name, value]: [string, string]) {
  const lines = value.split(/\r?\n/).map((line, i) => html`${i > 0 && html`<br/>`}${line}`)
  return html`<p><strong>${name}</strong><br/>${lines}</p>`
}
