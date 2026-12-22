import { NextResponse, type NextRequest } from "next/server"
import { safeNext } from "@/lib/auth/safe-next"
import { getServerClientOrThrow } from "@/lib/supabase/server"

/** Where links from Supabase's own email templates land. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get("code")

  if (!code) {
    const confirm = new URL("/auth/confirm", request.url)
    confirm.search = searchParams.toString()
    return NextResponse.redirect(confirm)
  }

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  const destination = error
    ? "/login?error=link_expired"
    : safeNext(searchParams.get("next"), "/set-password")
  return NextResponse.redirect(new URL(destination, request.url))
}
