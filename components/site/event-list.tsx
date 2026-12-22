"use client"

import { useState } from "react"
import Link from "next/link"
import season from "@/content/season.json"

const filters = [
  ["all", "All events"],
  ["perform", "Performances"],
  ["community", "Community"],
  ["learn", "Clinics and camp"],
  ["fund", "Fundraising"],
] as const

export function EventList() {
  const [filter, setFilter] = useState<string>("all")

  return (
    <>
      <div className="rf-filters" role="group" aria-label="Filter events">
        {filters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <ul className="rf-calendar">
        {season
          .filter((event) => filter === "all" || event.category === filter)
          .map((event) => (
            <li key={event.id} id={event.id}>
              <b>{event.when}</b>
              <div>
                <h3>{event.title}</h3>
                <p className="rf-when">{event.detail}</p>
                <p>{event.about}</p>
              </div>
              {event.href && (
                <Link className="rf-tl" href={event.href}>
                  {event.cta}
                </Link>
              )}
            </li>
          ))}
      </ul>
    </>
  )
}
