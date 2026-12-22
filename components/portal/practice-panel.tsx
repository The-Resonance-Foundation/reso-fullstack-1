"use client"

import { useState } from "react"
import { CalendarDays, Flame, Timer, Trash2 } from "lucide-react"
import { addPracticeLog, deletePracticeLog } from "@/app/actions/practice"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { PracticeWeekChart } from "@/components/portal/dashboard/lazy-charts"
import type { PracticeDayPoint } from "@/components/portal/dashboard/dashboard-charts"
import { StatCard } from "@/components/portal/dashboard/stat-card"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { celebrate } from "@/lib/celebrate"
import { dateKey, formatDateOnly } from "@/lib/format/date"
import { streakEndingOn } from "@/lib/practice/streak"
import type { PracticeLog, Student } from "@/types/database"

const daysBefore = (day: string, count: number) =>
  new Date(Date.parse(day) - count * 86_400_000).toISOString().slice(0, 10)

/** Minutes for each of the last 7 days, including the days with none. */
function lastWeek(logs: PracticeLog[]): PracticeDayPoint[] {
  return [6, 5, 4, 3, 2, 1, 0].map((count) => {
    const day = daysBefore(dateKey(), count)
    const minutes = logs
      .filter((log) => log.practiced_on === day)
      .reduce((sum, log) => sum + log.minutes, 0)
    return { day, minutes }
  })
}

/** Today may not be logged yet, which doesn't break a streak. */
function currentStreak(logs: PracticeLog[]) {
  const today = dateKey()
  const days = logs.map((log) => log.practiced_on)
  return streakEndingOn(days.includes(today) ? today : daysBefore(today, 1), days)
}

/** Newest day first. */
function groupByDay(logs: PracticeLog[]) {
  const days = [...new Set(logs.map((log) => log.practiced_on))].sort().reverse()
  return days.map((day) => ({ day, logs: logs.filter((log) => log.practiced_on === day) }))
}

export function LogPracticeDialog({ students }: { students: Student[] }) {
  const today = dateKey()
  const { dialog, state, pending, onSubmit } = useDialogForm(addPracticeLog, {
    onSuccess: () => celebrate(),
  })

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button disabled={students.length === 0}>
          <Timer className="h-4 w-4" aria-hidden />
          Log practice
        </Button>
      }
      title="Log practice"
      description="Record a practice session for one of your students. "
    >
      {students.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add an active student first.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="studentId">Student</Label>
            <Select
              name="studentId"
              defaultValue={students.length === 1 ? students[0].id : undefined}
              required
            >
              <SelectTrigger id="studentId">
                <SelectValue placeholder="Select student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.first_name} {student.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormFieldError errors={state?.errors?.studentId} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="minutes">Minutes</Label>
              <Input id="minutes" name="minutes" type="number" min={1} required />
              <FormFieldError errors={state?.errors?.minutes} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="practicedOn">Date</Label>
              <Input
                id="practicedOn"
                name="practicedOn"
                type="date"
                defaultValue={today}
                max={today}
                required
              />
              <FormFieldError errors={state?.errors?.practicedOn} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" name="notes" rows={2} />
            <FormFieldError errors={state?.errors?.notes} />
          </div>

          <DialogFooter>
            <SubmitButton pending={pending} pendingLabel="Saving...">
              Log practice
            </SubmitButton>
          </DialogFooter>
        </form>
      )}
    </FormDialog>
  )
}

function DeletePracticeLogAction({ log }: { log: PracticeLog }) {
  const studentName = log.students
    ? `${log.students.first_name} ${log.students.last_name}`
    : "this student"

  return (
    <ConfirmActionButton
      trigger={
        <Button
          size="icon"
          variant="destructiveOutline"
          className="h-8 w-8 shrink-0"
          aria-label={`Remove ${log.minutes} minutes on ${formatDateOnly(log.practiced_on)}`}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </Button>
      }
      title="Remove this practice entry?"
      description={`${log.minutes} minute${log.minutes === 1 ? "" : "s"} logged for ${studentName} on ${formatDateOnly(log.practiced_on)} will be removed.`}
      confirmLabel="Remove"
      action={deletePracticeLog}
      fields={{ id: log.id }}
    />
  )
}

export function PracticeOverview({
  students,
  logs,
}: {
  students: Student[]
  logs: PracticeLog[]
}) {
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)

  const shownLogs = selectedStudentId
    ? logs.filter((log) => log.student_id === selectedStudentId)
    : logs
  const week = lastWeek(shownLogs)
  const streak = currentStreak(shownLogs)

  if (!logs.length) {
    return (
      <EmptyState
        icon={<Timer aria-hidden />}
        title="No practice logged yet"
        description="What you log shows up here, with minutes for the week and days in a row."
      />
    )
  }

  return (
    <div className="space-y-6">
      {students.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={selectedStudentId === null ? "secondary" : "outline"}
            aria-pressed={selectedStudentId === null}
            onClick={() => setSelectedStudentId(null)}
          >
            All students
          </Button>
          {students.map((student) => (
            <Button
              key={student.id}
              size="sm"
              variant={selectedStudentId === student.id ? "secondary" : "outline"}
              aria-pressed={selectedStudentId === student.id}
              onClick={() => setSelectedStudentId(student.id)}
            >
              {student.first_name} {student.last_name}
            </Button>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Current streak"
          value={streak}
          icon={<Flame aria-hidden />}
          hint={streak === 0 ? "Log today to start one" : streak === 1 ? "day" : "days in a row"}
        />
        <StatCard
          index={1}
          label="Practice this week"
          value={week.reduce((sum, day) => sum + day.minutes, 0)}
          format="minutes"
          icon={<Timer aria-hidden />}
        />
        <StatCard
          index={2}
          label="Sessions logged"
          value={shownLogs.length}
          icon={<CalendarDays aria-hidden />}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Minutes per day, last 7 days</p>
        <PracticeWeekChart data={week} />
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-medium">History</h2>
        {groupByDay(shownLogs).map(({ day, logs: dayLogs }) => (
          <div key={day} className="space-y-2">
            <p className="text-sm text-muted-foreground">{formatDateOnly(day)}</p>
            <ul className="space-y-2">
              {dayLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {log.students?.first_name} {log.students?.last_name}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {log.minutes} min
                      </span>
                    </p>
                    {log.notes ? (
                      <p className="text-xs text-muted-foreground">{log.notes}</p>
                    ) : null}
                  </div>
                  <DeletePracticeLogAction log={log} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
