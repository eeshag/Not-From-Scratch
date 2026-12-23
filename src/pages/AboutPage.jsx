import './AboutPage.css'
import { Link } from 'react-router-dom'
import catchingStarsCard from '../assets/catching-stars-card.png'
import drawingGameCard from '../assets/drawing-game-card.png'
import spirographCard from '../assets/spirograph-card.png'
import coloringGameCard from '../assets/coloring-game-card.png'
import collectCard from '../assets/collect-card.png'

const games = [
  {
    name: 'Catching Stars',
    to: '/catching-stars',
    cardImage: catchingStarsCard,
    note: 'Space dog, yellow stars, and a very dangerous sun.',
  },
  {
    name: 'Drawing Game',
    to: '/drawing',
    cardImage: drawingGameCard,
    note: 'A rebuilt sketchpad with colors, zoom, and downloads.',
  },
  {
    name: 'Spirograph',
    to: '/spirograph',
    cardImage: spirographCard,
    note: 'Looping pen curves you can reshape and replay.',
  },
  {
    name: 'Coloring Game',
    to: '/coloring',
    cardImage: coloringGameCard,
    note: 'Six worksheets, tap-to-fill, and freehand color.',
  },
  {
    name: 'Collect!!',
    to: '/collect',
    cardImage: collectCard,
    note: 'One gem at a time, plus a bomb you should not touch.',
  },
]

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
  return (
    <main className="about-page">
      <div className="about-doodles" aria-hidden="true">
        <StarDoodle className="about-doodle about-doodle-star-a" />
        <StarDoodle className="about-doodle about-doodle-star-b" />
        <SwirlDoodle className="about-doodle about-doodle-swirl-a" />
        <SwirlDoodle className="about-doodle about-doodle-swirl-b" />
        <span className="about-blob about-blob-yellow" />
        <span className="about-blob about-blob-teal" />
        <span className="about-blob about-blob-pink" />
      </div>

      <section className="about-hero">
        <p className="about-kicker">a personal little site</p>
        <h1>What is Not From Scratch?</h1>
        <p className="about-lead">
          Not From Scratch is a collection of old Scratch games brought back to life.
          It is a personal little site of games, experiments, and nostalgia.
        </p>
        <div className="about-pills" aria-hidden="true">
          <span>games</span>
          <span>experiments</span>
          <span>nostalgia</span>
        </div>
      </section>

      <section className="about-story" aria-label="The story">
        <article className="about-card about-card-yellow">
          <p className="about-card-label">the old pile</p>
          <h2>Chaotic, badly designed, and fun</h2>
          <p>
            Years ago I made a pile of Scratch projects. They were chaotic, badly
            designed, weirdly difficult, and written with the coding skills of someone
            who had just discovered variables. They were also fun.
          </p>
        </article>

        <article className="about-card about-card-teal">
          <p className="about-card-label">the rebuild</p>
          <h2>Same spirit, fewer cursed mechanics</h2>
          <p>
            Instead of leaving them on an old Scratch account, this site rebuilds them
            into cleaner, playable versions. The point is to keep the original spirit
            of those projects, with smoother gameplay, clearer controls, and fewer
            cursed mechanics.
          </p>
        </article>

        <article className="about-card about-card-pink">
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
        <h2>How to wander around</h2>
        <p>
          The home page is a timeline of those projects, ordered by when they were
          published on Scratch.
        </p>
        <ol className="about-steps">
          <li>
            <span className="about-step-num">1</span>
            <div>
              <strong>Follow the timeline</strong>
              <p>Games sit in the order they first showed up on Scratch.</p>
            </div>
          </li>
          <li>
            <span className="about-step-num">2</span>
            <div>
              <strong>Click a game panel</strong>
              <p>That opens the rebuilt version, ready to play.</p>
            </div>
          </li>
          <li>
            <span className="about-step-num">3</span>
            <div>
              <strong>Read the notes beside it</strong>
              <p>Publish dates, original Scratch links, and a quick how-to live there.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="about-games">
        <h2>The rebuilt games</h2>
        <div className="about-game-grid">
          {games.map((game) => (
            <Link className="about-game-card" to={game.to} key={game.name} aria-label={game.name}>
              <img src={game.cardImage} alt="" />
              <p>{game.note}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="about-vibe">
        <p className="about-quote">Chill. Not corporate. Not startup-y.</p>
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
