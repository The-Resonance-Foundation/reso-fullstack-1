import "server-only"

import { sendHoursApprovedEmail } from "@/lib/email/volunteer"
import { generateVolunteerCertificatePdf } from "@/lib/pdf/volunteer-certificate"
import { createAdminClient } from "@/lib/supabase/admin"
import { isSuperseded, uncoveredHours } from "@/lib/volunteer/coverage"
import { sumVolunteerHours, volunteerHourDateRange } from "@/lib/volunteer/totals"
import type { Certificate, VolunteerHour } from "@/types/database"
import type { AppRole } from "@/types/enums"

type AdminClient = ReturnType<typeof createAdminClient>

/** A volunteer's hours in one chapter, or for the whole organization (null). */
export type CertificateScope = { userId: string; chapterId: string | null }

/** The highest of these the signer holds goes under their signature. */
const SIGNER_TITLES: [AppRole, string][] = [
  ["board_of_director", "Board of Directors"],
  ["program_administrator", "Program Administrator"],
  ["chapter_president", "Chapter President"],
]

async function loadCertificates(admin: AdminClient, { userId, chapterId }: CertificateScope) {
  const query = admin.from("certificates").select("*").eq("user_id", userId)
  const { data, error } = await (chapterId
    ? query.eq("chapter_id", chapterId)
    : query.is("chapter_id", null))
  if (error) throw error
  return data as Certificate[]
}

async function loadApprovedHours(admin: AdminClient, { userId, chapterId }: CertificateScope) {
  const query = admin
    .from("volunteer_hours")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "approved")
  const { data, error } = await (chapterId
    ? query.eq("chapter_id", chapterId)
    : query.is("chapter_id", null))
  if (error) throw error
  return data as VolunteerHour[]
}

/** Writes a certificate for every approved hour that doesn't have one yet. */
async function certifyNewHours(admin: AdminClient, scope: CertificateScope, issuerId: string) {
  const [approved, certificates] = await Promise.all([
    loadApprovedHours(admin, scope),
    loadCertificates(admin, scope),
  ])
  const hours = uncoveredHours(approved, certificates)
  const { start, end } = volunteerHourDateRange(hours)
  if (!start) return

  const { data: created, error } = await admin
    .from("certificates")
    .insert({
      user_id: scope.userId,
      chapter_id: scope.chapterId,
      certificate_type: "volunteer_service",
      title: "Volunteer Service Certificate",
      total_hours: sumVolunteerHours(hours),
      period_start: start,
      period_end: end,
      issued_by: issuerId,
      source_hour_ids: hours.map((hour) => hour.id),
    })
    .select("*")
    .single()
  if (error) throw error

  if (isSuperseded(created as Certificate, await loadCertificates(admin, scope))) {
    const { error: removeError } = await admin.from("certificates").delete().eq("id", created.id)
    if (removeError) throw removeError
    await certifyNewHours(admin, scope, issuerId)
  }
}

async function loadProfile(admin: AdminClient, userId: string) {
  const { data, error } = await admin
    .from("profiles")
    .select("full_name, email")
    .eq("id", userId)
    .maybeSingle()
  if (error) throw error
  return data
}

async function loadSigner(admin: AdminClient, userId: string | null) {
  if (!userId) return {}
  const [profile, { data: roles, error }] = await Promise.all([
    loadProfile(admin, userId),
    admin.from("user_roles").select("role").eq("user_id", userId).eq("status", "active"),
  ])
  if (error) throw error
  const held = roles.map(({ role }) => role)
  return {
    approverName: profile?.full_name ?? undefined,
    approverTitle: SIGNER_TITLES.find(([role]) => held.includes(role))?.[1],
  }
}

async function loadChapterName(admin: AdminClient, chapterId: string | null) {
  if (!chapterId) return null
  const { data, error } = await admin
    .from("chapters")
    .select("name")
    .eq("id", chapterId)
    .single()
  if (error) throw error
  return data.name as string
}

async function notifyVolunteer(
  admin: AdminClient,
  cert: Certificate,
  profile: { full_name: string; email: string | null } | null
) {
  const { error } = await admin.from("notifications").insert({
    user_id: cert.user_id,
    notification_type: "volunteer_approved",
    title: "Volunteer hours approved",
    body: `${Number(cert.total_hours)} hours approved. Your certificate is ready.`,
    link_path: "/dashboard/volunteer/certificates",
  })
  if (error) console.error("certificate notification", error.message)

  await sendHoursApprovedEmail({
    to: profile?.email,
    fullName: profile?.full_name ?? "Volunteer",
    totalHours: Number(cert.total_hours),
  })
}

/** Makes the PDF for a certificate that has none, then tells the volunteer. */
async function finishCertificate(admin: AdminClient, cert: Certificate) {
  const [profile, chapterName, signer] = await Promise.all([
    loadProfile(admin, cert.user_id),
    loadChapterName(admin, cert.chapter_id),
    loadSigner(admin, cert.issued_by),
  ])
  const pdf = await generateVolunteerCertificatePdf({
    volunteerName: profile?.full_name ?? "Volunteer",
    chapterName,
    totalHours: Number(cert.total_hours),
    periodStart: cert.period_start,
    periodEnd: cert.period_end,
    certificateId: cert.id,
    issuedAt: cert.issued_at,
    ...signer,
  })

  const storagePath = `${cert.user_id}/${cert.id}.pdf`
  const { error: uploadError } = await admin.storage
    .from("certificates")
    .upload(storagePath, pdf, { contentType: "application/pdf", upsert: true })
  if (uploadError) throw uploadError

  const { data: finished, error } = await admin
    .from("certificates")
    .update({ storage_path: storagePath })
    .eq("id", cert.id)
    .is("storage_path", null)
    .select("id")
  if (error) throw error
  if (finished.length) await notifyVolunteer(admin, cert, profile)
}

/**
 * Brings a volunteer's certificates up to date with their approved hours. Safe
 * to run again at any point: it picks up whatever an earlier try left undone.
 */
export async function issueCertificates(scope: CertificateScope, issuerId: string) {
  const admin = createAdminClient()
  await certifyNewHours(admin, scope, issuerId)
  const certificates = await loadCertificates(admin, scope)
  for (const cert of certificates.filter((c) => !c.storage_path)) {
    await finishCertificate(admin, cert)
  }
}
