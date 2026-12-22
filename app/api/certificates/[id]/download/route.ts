import { NextResponse } from "next/server"
import { z } from "zod"
import { canApproveVolunteerHours } from "@/lib/auth/permissions"
import { getActiveRoleNames, verifySession } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Certificate } from "@/types/database"
import { isOrgAdmin } from "@/types/enums"

type CertificateFile = Pick<
  Certificate,
  "user_id" | "chapter_id" | "storage_path" | "period_end"
>

const notFound = () => NextResponse.json({ error: "Certificate not found." }, { status: 404 })

async function canOpen(certificate: CertificateFile, userId: string) {
  return (
    certificate.user_id === userId ||
    isOrgAdmin(await getActiveRoleNames()) ||
    (await canApproveVolunteerHours(certificate.chapter_id))
  )
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await verifySession()
  const id = z.uuid().safeParse((await params).id)
  if (!id.success) return notFound()

  const admin = createAdminClient()
  const { data: certificate } = await admin
    .from("certificates")
    .select("user_id, chapter_id, storage_path, period_end")
    .eq("id", id.data)
    .maybeSingle<CertificateFile>()
  if (!certificate?.storage_path || !(await canOpen(certificate, user.id))) return notFound()

  const { data: file, error } = await admin.storage
    .from("certificates")
    .download(certificate.storage_path)
  if (error) {
    console.error("certificate download", id.data, error.message)
    return notFound()
  }

  // ?preview=1 opens the PDF in the browser instead of saving it.
  const preview = new URL(request.url).searchParams.get("preview") === "1"
  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="Volunteer-Service-Certificate-${certificate.period_end}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
