import type { Metadata } from "next"
import Link from "next/link"
import { Mark, PageHero, Photo } from "@/components/site/ui"
import news from "@/content/news.json"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "News",
  description: "Announcements, chapter updates and recaps from our clinics, camp and performances.",
  alternates: { canonical: routes.news },
}

export default function NewsPage() {
  return (
    <>
      <PageHero
        page="News"
        title={
          <>
            News from the <Mark>band hall.</Mark>
          </>
        }
        lede="Announcements, chapter updates and recaps from our clinics, camp and performances."
      />

      {news.map((story, i) => (
        <section key={story.id} id={story.id} className="rf-story">
          <article className={`rf-wrap rf-split${i % 2 ? " rf-flip" : ""}`}>
            <Photo
              className="rf-wide"
              file={`home/${story.image}`}
              alt={story.alt}
              position={story.position}
              sizes="(max-width: 1000px) 100vw, 580px"
            />
            <div className="rf-copy">
              <span className="rf-when">{story.date}</span>
              <h2>{story.title}</h2>
              {story.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {story.link && (
                <Link className="rf-btn rf-btn-navy" href={story.link.href}>
                  {story.link.label}
                </Link>
              )}
            </div>
          </article>
        </section>
      ))}
    </>
  )
}
