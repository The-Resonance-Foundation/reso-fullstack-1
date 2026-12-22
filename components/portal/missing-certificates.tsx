"use client"

import { retryCertificates } from "@/app/actions/volunteer-hours"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { MissingCertificate } from "@/lib/data/volunteer-hours"

function MissingRow({ item }: { item: MissingCertificate }) {
  const { pending, onSubmit } = useFormAction(retryCertificates)

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-medium">{item.volunteerName}</p>
        <p className="text-sm text-muted-foreground">
          {item.chapterName ?? "Whole organization"}
        </p>
      </div>
      <form onSubmit={onSubmit}>
        <input type="hidden" name="userId" value={item.userId} />
        <input type="hidden" name="chapterId" value={item.chapterId ?? "org"} />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Issuing..." : "Issue certificate"}
        </Button>
      </form>
    </li>
  )
}

/** Shown only when an approval went through but its certificate didn't. */
export function MissingCertificates({ items }: { items: MissingCertificate[] }) {
  if (!items.length) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Certificates still to issue</CardTitle>
        <CardDescription>
          These hours are approved, but the certificate didn&apos;t go out.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <MissingRow key={`${item.userId}:${item.chapterId}`} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
