import './HomePage.css'
import { Link } from 'react-router-dom'
import { ScratchKatConfetti } from '../components/ScratchKatConfetti.jsx'
import catchingStarsCard from '../assets/catching-stars-card.png'
import drawingGameCard from '../assets/drawing-game-card.png'
import spirographCard from '../assets/spirograph-card.png'
import coloringGameCard from '../assets/coloring-game-card.png'

const games = [
  {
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
    name: 'Coloring Game',
    published: '2020-06-10',
    facts: [
      'Pick from 6 coloring worksheets and color them your way.',
      'Tap to fill sections, color freehand under the lines, zoom, and download.',
    ],
    scratchUrl: 'https://scratch.mit.edu/projects/402927688/',
    to: '/coloring',
    cardImage: coloringGameCard,
    cardBorder: '#9b6dff',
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

function GamePanel({ game }) {
  return (
    <Link className="timeline-panel timeline-panel-image" to={game.to} aria-label={game.name}>
      <img src={game.cardImage} alt="" />
    </Link>
  )
}

export default function HomePage() {
  return (
    <main className="front-page">
      <ScratchKatConfetti />

      <header className="hero-wrap">
        <p className="subtitle">
          Old Scratch projects rebuilt into clean, playable little games.
        </p>
      </header>

      <section className="timeline" aria-label="Game timeline">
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
