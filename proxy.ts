import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { safeNext } from "@/lib/auth/safe-next"
import { siteConfig } from "@/lib/config/site"

const signedOutOnly = ["/login", "/signup", "/enroll/parent", "/join"]

export async function proxy(request: NextRequest) {
  if (!siteConfig.features.authEnabled) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
          // Keeps a response that carries someone's session out of shared caches.
          Object.entries(headers).forEach(([name, value]) => {
            response.headers.set(name, value)
          })
        },
      },
    }
  )

  // A session refreshed on this request must reach the browser even when it is
  // sent elsewhere; its old refresh token no longer works.
  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    redirect.headers.set("Cache-Control", "private, no-store")
    return redirect
  }

  // Local ES256 verification against the cached JWKS: no auth-server round
  // trip on every request. getClaims still refreshes an expired session, and
  // this only gates redirects: pages check the session again, and RLS guards
  // the data.
  const { data, error } = await supabase.auth.getClaims()
  let signedIn = Boolean(data?.claims.sub)
  if (error) {
    const { data: fallback } = await supabase.auth.getUser()
    signedIn = Boolean(fallback.user)
  }

  const { pathname, search, searchParams } = request.nextUrl

  if (pathname.startsWith("/dashboard") && !signedIn) {
    return redirectTo(`/login?next=${encodeURIComponent(pathname + search)}`)
  }
  if (signedOutOnly.includes(pathname) && signedIn) {
    return redirectTo(safeNext(searchParams.get("next")))
  }

  return response
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/signup",
    "/enroll/parent",
    "/join",
    // These read the session, and pages can't save a refreshed one.
    "/auth/confirm",
    "/set-password",
  ],
}
