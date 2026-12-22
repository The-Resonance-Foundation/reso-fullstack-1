import type { AppRole } from "@/types/enums"

export const ROLE_LABELS: Record<AppRole, string> = {
  student_parent: "Parent",
  tutor: "Tutor",
  volunteer: "Volunteer / Performer",
  chapter_officer: "Chapter Officer",
  chapter_president: "Chapter President",
  corporate_officer: "Corporate Officer",
  program_administrator: "Program Administrator",
  board_of_director: "Board Member",
}
