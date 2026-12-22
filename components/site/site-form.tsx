"use client"

import { startTransition, useActionState, useRef, useState } from "react"
import { sendSiteForm } from "@/app/actions/site-forms"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import type { ActionState } from "@/lib/actions/state"
import type { SiteFormKind } from "@/lib/site-forms"

const CAPTCHA_ON = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

async function waitForCaptcha(form: HTMLFormElement) {
  for (let i = 0; CAPTCHA_ON && i < 50; i++) {
    if (form.querySelector<HTMLInputElement>('[name="captchaToken"]')?.value) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}

type SiteFormProps = {
  kind: SiteFormKind
  submitLabel: string
  success: string
  className?: string
  buttonClassName?: string
  children: React.ReactNode
}

/** A public form that emails the team. What was typed stays put if sending fails. */
export function SiteForm({
  kind,
  submitLabel,
  success,
  className = "rf-form",
  buttonClassName = "rf-btn-navy",
  children,
}: SiteFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  // The spam check only loads once someone starts filling in the form.
  const [started, setStarted] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [state, submit, pending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const next = await sendSiteForm(prev, formData)
      if (next?.success) formRef.current?.reset()
      return next
    },
    undefined
  )
  const busy = waiting || pending

  return (
    <form
      ref={formRef}
      className={className}
      onFocus={() => setStarted(true)}
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const form = e.currentTarget
        setWaiting(true)
        await waitForCaptcha(form)
        setWaiting(false)
        const formData = new FormData(form)
        startTransition(() => submit(formData))
      }}
    >
      <input type="hidden" name="form" value={kind} />
      {children}
      {started && <TurnstileWidget resetSignal={state} />}
      <button className={`rf-btn ${buttonClassName}`} type="submit" aria-disabled={busy}>
        {busy ? "Sending" : submitLabel}
      </button>
      <p role="status" className="rf-form-status">
        {!busy && state && (state.success ? success : state.message)}
      </p>
    </form>
  )
}
