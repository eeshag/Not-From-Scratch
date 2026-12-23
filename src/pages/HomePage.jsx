import './HomePage.css'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { GamePreview } from '../components/GamePreview.jsx'
import { ScratchKatConfetti } from '../components/ScratchKatConfetti.jsx'
import { ScratchKatWander } from '../components/ScratchKatWander.jsx'
import { ScratchKatZoom } from '../components/ScratchKatZoom.jsx'
import logoImage from '../assets/not-from-scratch-banner.png'
import catchingStarsCard from '../assets/catching-stars-card.png'
import drawingGameCard from '../assets/drawing-game-card.png'
import spirographCard from '../assets/spirograph-card.png'
import coloringGameCard from '../assets/coloring-game-card.png'
import collectCard from '../assets/collect-card.png'

const games = [
  {
    id: 'catching-stars',
    name: 'Catching Stars',
    published: '2020-05-31',
    publishedLabel: 'May 31, 2020',
    facts: [
      'Move the space dog with the arrow keys.',
      'Collect every yellow star. Starfish cost a life, and the sun ends the game.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/400750723/',
    to: '/catching-stars',
    cardImage: catchingStarsCard,
    cardBorder: '#03099b',
  },
  {
    id: 'drawing',
    name: 'Drawing Game',
    published: '2020-06-07',
    publishedLabel: 'Jun 07, 2020',
    facts: [
      'Draw with the mouse or the arrow keys.',
      'Pen, eraser, colors, zoom, and a download for your drawing.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/402261773/',
    to: '/drawing',
    cardImage: drawingGameCard,
    cardBorder: '#e945a9',
  },
  {
    id: 'spirograph',
    name: 'Spirograph',
    published: '2020-06-09',
    publishedLabel: 'Jun 09, 2020',
    facts: [
      'A looping pen curve you can reshape.',
      'Change edges, sides, and distance, then start or stop it.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/403537003/',
    to: '/spirograph',
    cardImage: spirographCard,
    cardBorder: '#0a4a2b',
  },
  {
    id: 'coloring',
    name: 'Coloring Game',
    published: '2020-06-07',
    publishedLabel: 'Jun 07, 2020',
    facts: [
      'Pick from 6 coloring worksheets and color them your way.',
      'Tap to fill sections, color freehand under the lines, zoom, and download.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/402927688/',
    to: '/coloring',
    cardImage: coloringGameCard,
    cardBorder: '#9b6dff',
  },
  {
    id: 'collect',
    name: 'Collect!!',
    published: '2020-07-07',
    publishedLabel: 'Jul 07, 2020',
    facts: [
      'Pick a character, then collect one gem at a time. It respawns somewhere else.',
      'Avoid the spiky bomb. Your collector follows the mouse, and Stop playing wraps up the run.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/409440801/',
    to: '/collect',
    cardImage: collectCard,
    cardBorder: '#7166ff',
  },
].sort((a, b) => a.published.localeCompare(b.published))

function GameInfo({ game, align }) {
  return (
    <div
      className={`timeline-info timeline-info-${align}`}
      style={{ '--card-border': game.cardBorder }}
    >
      <ul>
        {game.publishedLabel && <li>Published on {game.publishedLabel}</li>}
        {game.scratchUrl && (
          <li>
            <a href={game.scratchUrl} target="_blank" rel="noreferrer">
              Play Original Game Here
            </a>
          </li>
        )}
        {game.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
    </div>
  )
}

function useCanHoverPreview() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const update = () => {
      setCanHover(hoverQuery.matches && !motionQuery.matches)
    }

    update()
    hoverQuery.addEventListener('change', update)
    motionQuery.addEventListener('change', update)
    return () => {
      hoverQuery.removeEventListener('change', update)
      motionQuery.removeEventListener('change', update)
    }
  }, [])

  return canHover
}

function GamePanel({ game }) {
  const canHoverPreview = useCanHoverPreview()
  const [previewing, setPreviewing] = useState(false)

  return (
    <Link
      className={`timeline-panel timeline-panel-image${previewing ? ' is-previewing' : ''}`}
      to={game.to}
      aria-label={game.name}
      style={{ '--card-border': game.cardBorder }}
      onMouseEnter={() => {
        if (canHoverPreview) setPreviewing(true)
      }}
      onMouseLeave={() => setPreviewing(false)}
      onFocus={() => {
        if (canHoverPreview) setPreviewing(true)
      }}
      onBlur={() => setPreviewing(false)}
    >
      <img src={game.cardImage} alt="" />
      {canHoverPreview && <GamePreview gameId={game.id} active={previewing} />}
    </Link>
  )
}

export default function HomePage() {
  const location = useLocation()

  useEffect(() => {
    if (location.hash === '#timeline') {
      document.getElementById('timeline')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }, [location.hash])

  function startTimeline(event) {
    event.preventDefault()
    document.getElementById('timeline')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="front-page">
      <ScratchKatConfetti />

      <section className="landing" aria-label="Not From Scratch">
        <ScratchKatZoom />
        <img className="landing-logo" src={logoImage} alt="Not From Scratch" />
        <p className="subtitle">
          Old Scratch projects rebuilt into clean, playable little games.
        </p>
        <a className="landing-start" href="#timeline" onClick={startTimeline}>
          Start
        </a>
      </section>

      <section className="timeline" id="timeline" aria-label="Game timeline">
        <ScratchKatWander />
        <ol>
          {games.map((game, index) => {
            const panelOnLeft = index % 2 === 0
            return (
              <li
                className={`timeline-item ${panelOnLeft ? 'panel-left' : 'panel-right'}`}
                key={game.name}
              >
                <div className="timeline-slot timeline-slot-left">
                  {panelOnLeft ? <GamePanel game={game} /> : <GameInfo game={game} align="right" />}
                </div>
                <div className="timeline-marker" aria-hidden="true" />
                <div className="timeline-slot timeline-slot-right">
                  {panelOnLeft ? <GameInfo game={game} align="left" /> : <GamePanel game={game} />}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
    </main>
  )
}
