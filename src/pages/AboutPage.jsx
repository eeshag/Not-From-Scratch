import './AboutPage.css'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

function StarDoodle({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M32 4.5 38.8 22l18.7 1.2-14.4 12.1 4.6 18.2L32 43.8 16.3 53.5l4.6-18.2L6.5 23.2 25.2 22 32 4.5Z"
        fill="currentColor"
      />
    </svg>
  )
}

function SwirlDoodle({ className }) {
  return (
    <svg className={className} viewBox="0 0 80 80" aria-hidden="true">
      <path
        d="M18 42c0-16 14-28 30-24 12 3 18 16 12 26-5 8-16 10-22 4-5-5-3-13 4-15 5-1 9 3 8 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function AboutPage() {
  const pageRef = useRef(null)

  useEffect(() => {
    const root = pageRef.current
    if (!root) return undefined

    const items = [...root.querySelectorAll('[data-reveal]')]
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion) {
      items.forEach((item) => item.classList.add('is-visible'))
      return undefined
    }

    root.classList.add('is-ready')

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.16, rootMargin: '0px 0px -6% 0px' },
    )

    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <main className="about-page" ref={pageRef}>
      <div className="about-doodles" aria-hidden="true">
        <StarDoodle className="about-doodle about-doodle-star-a" />
        <StarDoodle className="about-doodle about-doodle-star-b" />
        <SwirlDoodle className="about-doodle about-doodle-swirl-a" />
        <SwirlDoodle className="about-doodle about-doodle-swirl-b" />
        <span className="about-blob about-blob-yellow" />
        <span className="about-blob about-blob-teal" />
        <span className="about-blob about-blob-orange" />
      </div>

      <section className="about-hero">
        <p className="about-kicker" data-reveal>
          a personal little site
        </p>
        <h1 data-reveal>What is Not From Scratch?</h1>
        <p className="about-lead" data-reveal>
          Not From Scratch is a collection of old Scratch games brought back to life.
          It is a personal little site of games, experiments, and nostalgia.
        </p>
        <div className="about-pills" aria-hidden="true">
          <span data-reveal>games</span>
          <span data-reveal>experiments</span>
          <span data-reveal>nostalgia</span>
        </div>
      </section>

      <section className="about-story" aria-label="The story">
        <article className="about-card about-card-yellow" data-reveal>
          <p className="about-card-label">the old pile</p>
          <h2>Chaotic, badly designed, and fun</h2>
          <p>
            Years ago I made a pile of Scratch projects. They were chaotic, badly
            designed, weirdly difficult, and written with the coding skills of someone
            who had just discovered variables. They were also fun.
          </p>
        </article>

        <article className="about-card about-card-teal" data-reveal>
          <p className="about-card-label">the rebuild</p>
          <h2>Same spirit, fewer cursed mechanics</h2>
          <p>
            Instead of leaving them on an old Scratch account, this site rebuilds them
            into cleaner, playable versions. The point is to keep the original spirit
            of those projects, with smoother gameplay, clearer controls, and fewer
            cursed mechanics.
          </p>
        </article>

        <article className="about-card about-card-orange" data-reveal>
          <p className="about-card-label">why this exists</p>
          <h2>Scratch got me into coding</h2>
          <p>
            Scratch is what got me into coding. Looking back at those projects is
            sentimental, because they remember how fun it felt to make something move
            on the screen before frameworks, deployment, and production bugs.
          </p>
        </article>
      </section>

      <section className="about-howto">
        <h2 data-reveal>How to wander around</h2>
        <p data-reveal>
          The home page is a timeline of those projects, ordered by when they were
          published on Scratch.
        </p>
        <ol className="about-steps">
          <li data-reveal>
            <span className="about-step-num">1</span>
            <div>
              <strong>Follow the timeline</strong>
              <p>Games sit in the order they first showed up on Scratch.</p>
            </div>
          </li>
          <li data-reveal>
            <span className="about-step-num">2</span>
            <div>
              <strong>Click a game panel</strong>
              <p>That opens the rebuilt version, ready to play.</p>
            </div>
          </li>
          <li data-reveal>
            <span className="about-step-num">3</span>
            <div>
              <strong>Read the notes beside it</strong>
              <p>Publish dates, original Scratch links, and a quick how-to live there.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="about-vibe" data-reveal>
        <p>
          This site is meant to feel chill. Just old ideas rebuilt with better skills,
          plus whatever weird experiments come next.
        </p>
        <Link className="about-cta" to="/#timeline">
          Back to the timeline
        </Link>
      </section>
    </main>
  )
}
