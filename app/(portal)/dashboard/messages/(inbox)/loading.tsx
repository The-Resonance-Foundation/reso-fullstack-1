import { Skeleton } from "@/components/ui/skeleton"

export default function ConversationLoading() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4" aria-busy="true">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-12 w-2/3 rounded-2xl" />
      <Skeleton className="h-12 w-1/2 self-end rounded-2xl" />
      <Skeleton className="h-16 w-3/5 rounded-2xl" />
    </div>
  )
}
