import "server-only"

import { revalidatePath } from "next/cache"
import { routes } from "@/lib/routes"

export function revalidateAdminPaths() {
  revalidatePath(routes.portal.admin.donations)
  revalidatePath(routes.portal.admin.auditLogs)
  revalidatePath(routes.portal.dashboard)
}

export function revalidateAnnouncementPaths() {
  revalidatePath(routes.portal.announcements)
  revalidatePath(routes.portal.admin.announcements)
}

export function revalidateTutorStudentPaths(studentId: string) {
  revalidatePath(routes.portal.tutorStudents)
  revalidatePath(routes.portal.tutorStudent(studentId))
  revalidatePath(routes.portal.lessons)
  revalidatePath(routes.portal.assignments)
  revalidatePath(routes.portal.resources)
  revalidatePath(routes.portal.calendar)
}

export function revalidateVolunteerPaths() {
  revalidatePath(routes.portal.volunteerHours)
  revalidatePath(routes.portal.volunteerCertificates)
  revalidatePath(routes.portal.admin.volunteerHours)
}
