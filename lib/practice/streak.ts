const dayBefore = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)

/** How many days in a row were practiced, counting back from `lastDay`. */
export function streakEndingOn(lastDay: string, practicedDays: string[]) {
  const practiced = new Set(practicedDays)
  let streak = 0
  for (let day = lastDay; practiced.has(day); day = dayBefore(day)) streak++
  return streak
}
