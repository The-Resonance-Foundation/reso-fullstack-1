"use client"

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Keeps the newest message in view, unless someone has scrolled up to read.
 * Sending a message always brings the view back down.
 */
export function MessageScroller({
  firstId,
  lastId,
  lastIsMine,
  children,
}: {
  firstId: string | undefined
  lastId: string | undefined
  lastIsMine: boolean
  children: React.ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const previous = useRef({ firstId, lastId, height: 0 })
  const [atBottom, setAtBottom] = useState(true)

  function scrollToEnd() {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }

  const onMessagesChanged = useEffectEvent(() => {
    const element = box.current
    if (!element) return
    const before = previous.current
    if (atBottom || (lastIsMine && before.lastId !== lastId)) {
      scrollToEnd()
    } else if (before.firstId !== firstId) {
      // Earlier messages were added above: stay on the one being read.
      element.scrollTop += element.scrollHeight - before.height
    }
    previous.current = { firstId, lastId, height: element.scrollHeight }
  })
  useLayoutEffect(() => onMessagesChanged(), [firstId, lastId])

  // The message box growing, or a phone keyboard opening, shrinks the list.
  const onResize = useEffectEvent(() => {
    if (atBottom) scrollToEnd()
  })
  useEffect(() => {
    if (!box.current) return
    const observer = new ResizeObserver(() => onResize())
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) =>
          setAtBottom(scrollHeight - scrollTop - clientHeight < 80)
        }
        role="log"
        aria-label="Messages"
        tabIndex={0}
        className="h-full overflow-y-auto overscroll-contain px-3 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-4"
      >
        {children}
      </div>
      {atBottom ? null : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={scrollToEnd}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-lg"
        >
          <ArrowDown aria-hidden />
          Newest messages
        </Button>
      )}
    </div>
  )
}
