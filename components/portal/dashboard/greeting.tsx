import { MapPin } from "lucide-react"
import { formatLongDay } from "@/lib/format/date"

export function Greeting({
  fullName,
  chapterName,
  signedInAs,
}: {
  fullName?: string | null
  chapterName?: string
  /** Shown to people without a role yet, so they know which account they used. */
  signedInAs?: string
}) {
  const firstName = fullName?.trim().split(/\s+/)[0]

  return (
    <div className="animate-fade-up flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div>
        <p className="text-sm text-muted-foreground">{formatLongDay()}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          Welcome back{firstName ? `, ${firstName}` : ""}
        </h1>
        {signedInAs ? (
          <p className="mt-2 text-sm text-muted-foreground">Signed in as {signedInAs}.</p>
        ) : null}
      </div>
      {chapterName ? (
        <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
          {chapterName} chapter
        </p>
      ) : null}
    </div>
  )
}
