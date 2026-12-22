import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  assignmentSchema,
  availabilitySchema,
  practiceLogSchema,
  requestLessonSchema,
  scheduleLessonSchema,
} from "./lessons"

const id = "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db"

beforeEach(() => {
  // 8 PM on January 9 in Dallas, already January 10 in UTC.
  vi.useFakeTimers({ now: new Date("2027-01-10T02:00:00Z") })
})
afterEach(() => {
  vi.useRealTimers()
})

describe("lesson form", () => {
  const lesson = {
    studentId: id,
    scheduledStart: "2027-01-12T16:00",
    scheduledEnd: "2027-01-12T17:00",
  }
  const fails = (changes: object) =>
    !scheduleLessonSchema.safeParse({ ...lesson, ...changes }).success

  it("stores 4 PM as 4 PM Central", () => {
    const { scheduledStart } = scheduleLessonSchema.parse(lesson)
    expect(scheduledStart.toISOString()).toBe("2027-01-12T22:00:00.000Z")
  })

  it("turns away past, backwards and very long lessons", () => {
    expect(fails({ scheduledStart: "2027-01-09T19:00", scheduledEnd: "2027-01-09T21:00" })).toBe(true)
    expect(fails({ scheduledEnd: "2027-01-12T16:00" })).toBe(true)
    expect(fails({ scheduledEnd: "2027-01-13T17:00" })).toBe(true)
  })

  it("takes only https meeting links", () => {
    expect(fails({ meetingLink: "https://zoom.us/j/123" })).toBe(false)
    for (const meetingLink of ["javascript:alert(1)", "http://zoom.us/j/1", "zoom.us"]) {
      expect(fails({ meetingLink })).toBe(true)
    }
  })
})

describe("availability form", () => {
  const slot = { chapterId: id, dayOfWeek: "2", startTime: "16:00", endTime: "17:00" }

  it("needs a real day and an end after the start", () => {
    expect(availabilitySchema.safeParse(slot).success).toBe(true)
    expect(availabilitySchema.safeParse({ ...slot, dayOfWeek: null }).success).toBe(false)
    expect(availabilitySchema.safeParse({ ...slot, endTime: "16:00" }).success).toBe(false)
    expect(availabilitySchema.safeParse({ ...slot, endTime: "25:00" }).success).toBe(false)
  })
})

describe("student work", () => {
  const practiced = (practicedOn: string, minutes: unknown = "30") =>
    practiceLogSchema.safeParse({ studentId: id, minutes, practicedOn }).success

  it("logs practice from the past year, up to today in Dallas", () => {
    expect(practiced("2027-01-09")).toBe(true)
    expect(practiced("2027-01-10")).toBe(false)
    expect(practiced("2026-01-09")).toBe(true)
    expect(practiced("2026-01-08")).toBe(false)
  })

  it("limits the minutes", () => {
    expect(practiced("2027-01-09", "600")).toBe(true)
    for (const minutes of ["0", "601", "1.5", "", "abc"]) {
      expect(practiced("2027-01-09", minutes)).toBe(false)
    }
  })

  it("keeps due dates from today on", () => {
    const due = (dueDate?: string) =>
      assignmentSchema.safeParse({ studentId: id, title: "Scales", dueDate }).success
    expect(due()).toBe(true)
    expect(due("2027-01-09")).toBe(true)
    expect(due("2027-01-08")).toBe(false)
    expect(due("2027-02-30")).toBe(false)
  })

  it("asks for a real date in a lesson request", () => {
    const request = { studentId: id, tutorUserId: id, availabilityId: id }
    expect(requestLessonSchema.safeParse({ ...request, date: "2027-01-12" }).success).toBe(true)
    expect(requestLessonSchema.safeParse({ ...request, date: "2027-02-30" }).success).toBe(false)
  })
})
