import type { Applicant } from "@/types/database"
import { REQUESTABLE_OFFICER_ROLES, type ApplicantStage, type AppRole } from "@/types/enums"

/**
 * The role an application asks for, or null when it asks for something the
 * application form never offers.
 */
export function roleForApplicant(
  applicant: Pick<Applicant, "type" | "requested_role">
): AppRole | null {
  switch (applicant.type) {
    case "tutor":
    case "volunteer":
      return applicant.type
    case "officer": {
      const requested = applicant.requested_role ?? "chapter_officer"
      return REQUESTABLE_OFFICER_ROLES.find((role) => role === requested) ?? null
    }
    default:
      return null
  }
}

/**
 * Stage changes a reviewer can make by hand. Accepting and rejecting are
 * missing on purpose: those are decisions, with their own actions.
 */
const NEXT_STAGES: Record<ApplicantStage, ApplicantStage[]> = {
  interested: ["applied"],
  applied: [],
  // Only old records are "accepted". Send them back to be decided properly.
  accepted: ["applied"],
  active: ["alumni"],
  alumni: [],
  rejected: [],
}

export const nextApplicantStages = (stage: ApplicantStage) => NEXT_STAGES[stage]
