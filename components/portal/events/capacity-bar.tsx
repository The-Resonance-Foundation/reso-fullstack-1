import { Progress } from "@/components/ui/progress"
import { remainingEventCapacity } from "@/lib/events/rules"

export function CapacityBar({ capacity, goingCount }: { capacity: number; goingCount: number }) {
  const isFull = remainingEventCapacity(capacity, goingCount) === 0
  return (
    <div className="space-y-1.5">
      <Progress
        value={Math.min(100, (goingCount / capacity) * 100)}
        aria-label="Spots taken"
        className="h-1.5"
      />
      <p className="text-xs text-muted-foreground">
        {goingCount} of {capacity} spots taken{isFull ? ", full" : ""}
      </p>
    </div>
  )
}
