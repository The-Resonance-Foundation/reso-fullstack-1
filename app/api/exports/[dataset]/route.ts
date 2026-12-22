import { NextResponse } from "next/server"
import { getProfile, verifySession } from "@/lib/auth/session"
import { dateKey } from "@/lib/format/date"
import { createAdminClient } from "@/lib/supabase/admin"
import { toCsv } from "./csv"
import { DATASETS } from "./datasets"

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status })

/** These files hold families' and donors' details, so keep track of who took one. */
async function logExport(userId: string, dataset: string, rowCount: number) {
  const profile = await getProfile()
  const { error } = await createAdminClient().from("audit_logs").insert({
    actor_user_id: userId,
    action: "audit_note",
    entity_type: "export",
    entity_id: null,
    chapter_id: null,
    summary: `${profile?.full_name ?? "A member"} downloaded the ${dataset.replace("-", " ")} spreadsheet (${rowCount} rows)`,
    metadata: { dataset, row_count: rowCount },
  })
  if (error) throw error
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ dataset: string }> }
) {
  const user = await verifySession()
  const { dataset: name } = await params
  const dataset = Object.hasOwn(DATASETS, name) ? DATASETS[name] : undefined
  if (!dataset) return refuse("There is no such export.", 404)
  if (!(await dataset.isAllowed())) return refuse("You can't export this.", 403)

  try {
    const rows = await dataset.loadRows()
    await logExport(user.id, name, rows.length)
    return new NextResponse(toCsv(dataset.headers, rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="resonance-${name}-${dateKey()}.csv"`,
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    console.error("export failed", name, error)
    return refuse("The export didn't work. Please try again.", 500)
  }
}
