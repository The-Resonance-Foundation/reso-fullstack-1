import type { Certificate, VolunteerHour } from "@/types/database"

type CoveringCertificate = Pick<Certificate, "source_hour_ids">

/** Approved hours that no certificate counts yet. */
export function uncoveredHours<Hour extends Pick<VolunteerHour, "id">>(
  approved: Hour[],
  certificates: CoveringCertificate[]
): Hour[] {
  const covered = new Set(certificates.flatMap((cert) => cert.source_hour_ids))
  return approved.filter((hour) => !covered.has(hour.id))
}

/**
 * Two approvals at the same moment can each write a certificate for the same
 * hours. Both then look, and both agree that the older one stands.
 */
export function isSuperseded(
  mine: Pick<Certificate, "id" | "created_at" | "source_hour_ids">,
  all: Pick<Certificate, "id" | "created_at" | "source_hour_ids">[]
) {
  const age = (cert: typeof mine) => `${cert.created_at} ${cert.id}`
  return all.some(
    (cert) =>
      cert.id !== mine.id &&
      age(cert) < age(mine) &&
      cert.source_hour_ids.some((id) => mine.source_hour_ids.includes(id))
  )
}
