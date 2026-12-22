import Link from "next/link"
import { routes } from "@/lib/routes"

const steps = [
  "Create a parent account for your household",
  "Confirm your email address",
  "Add each student in the parent portal",
  "Your chapter reviews and approves each student",
]

export function EnrollSteps() {
  return (
    <div className="rf-form">
      <h3>How enrollment works</h3>
      <ol className="rf-enroll-steps">
        {steps.map((step, i) => (
          <li key={step}>
            <b>{i + 1}</b>
            {step}
          </li>
        ))}
      </ol>
      <Link className="rf-btn rf-btn-navy" href={routes.enrollParent}>
        Create parent account
      </Link>
      <p className="rf-form-note">
        Already have an account? <Link href={routes.auth.login}>Log in</Link> to add students in the
        portal.
      </p>
    </div>
  )
}
