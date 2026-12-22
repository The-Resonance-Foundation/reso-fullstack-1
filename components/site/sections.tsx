/** Blocks that appear on more than one public page. */
import { Photo } from "@/components/site/ui"
import home from "@/content/home.json"

export function ChapterSteps() {
  return (
    <ol className="rf-steps rf-steps-line" data-steps>
      {home.chapterSteps.map((step, i) => (
        <li key={step.title}>
          <b>{i + 1}</b>
          <div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function LeadCampMedia() {
  return (
    <div className="rf-lead-media">
      <Photo
        file="home/lead-to-succeed-binder.webp"
        alt="A camper takes notes in the Lead To Succeed leadership camp binder"
        sizes="(max-width: 1000px) 76vw, 420px"
      />
      <div className="rf-date" data-parallax="0.12" data-rotate="-6">
        May <b>24</b> 2027
      </div>
    </div>
  )
}
