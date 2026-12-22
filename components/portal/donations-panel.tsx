"use client"

import { useMemo } from "react"
import { Coins, Plus } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { recordManualDonation } from "@/app/actions/donations"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { dateKey, formatDate } from "@/lib/format/date"
import type { Donation } from "@/types/database"
import { formatMoney } from "@/lib/format/number"

const SOURCE_LABEL: Record<string, string> = {
  paypal_webhook: "PayPal",
  manual: "Manual",
}

export function DonationsDataTable({ donations }: { donations: Donation[] }) {
  const columns = useMemo<ColumnDef<Donation>[]>(
    () => [
      {
        id: "donor",
        header: "Donor",
        accessorFn: (row) =>
          `${row.payer_name ?? ""} ${row.payer_email ?? ""}`.trim() || "Anonymous",
        cell: ({ row }) => {
          const { payer_name, payer_email } = row.original
          if (!payer_name && !payer_email) {
            return <span className="text-muted-foreground">Anonymous</span>
          }
          return (
            <div className="min-w-0">
              {payer_name ? (
                <p className="truncate font-medium">{payer_name}</p>
              ) : null}
              {payer_email ? (
                <p className="truncate text-xs text-muted-foreground">{payer_email}</p>
              ) : null}
            </div>
          )
        },
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className="font-medium tabular-nums">
            {formatMoney(Number(row.original.amount), row.original.currency)}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ row }) => (
          <Badge variant="secondary">
            {SOURCE_LABEL[row.original.source] ?? row.original.source}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "donated_at",
        header: "Date",
        cell: ({ row }) => formatDate(row.original.donated_at),
      },
      {
        accessorKey: "notes",
        header: "Notes",
        cell: ({ row }) => (
          <p className="max-w-xs text-muted-foreground">{row.original.notes}</p>
        ),
      },
    ],
    []
  )

  return (
    <DataTable
      columns={columns}
      data={donations}
      searchPlaceholder="Search this page"
      pageSize={donations.length}
      emptyState={
        <EmptyState
          icon={<Coins aria-hidden />}
          title="No donations yet"
          description="PayPal donations and the ones you record by hand will show up here."
        />
      }
    />
  )
}

export function RecordDonationDialog() {

  const { dialog, state, pending, onSubmit } = useDialogForm(recordManualDonation)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm">
          <Plus aria-hidden />
          Record donation
        </Button>
      }
      title="Record a donation"
      description="For checks, cash, and other gifts that didn&apos;t come through PayPal."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input id="amount" name="amount" type="number" step="0.01" min="0.01" required />
            <FormFieldError errors={state?.errors?.amount} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Input id="currency" name="currency" defaultValue="USD" maxLength={3} required />
            <FormFieldError errors={state?.errors?.currency} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="donatedAt">Donation date</Label>
          <Input id="donatedAt" name="donatedAt" type="date" defaultValue={dateKey()} max={dateKey()} required />
          <FormFieldError errors={state?.errors?.donatedAt} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="payerName">Donor name (optional)</Label>
            <Input id="payerName" name="payerName" />
            <FormFieldError errors={state?.errors?.payerName} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payerEmail">Donor email (optional)</Label>
            <Input id="payerEmail" name="payerEmail" type="email" />
            <FormFieldError errors={state?.errors?.payerEmail} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes (optional)</Label>
          <Textarea id="notes" name="notes" rows={2} />
          <FormFieldError errors={state?.errors?.notes} />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {pending ? "Recording..." : "Record donation"}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}
