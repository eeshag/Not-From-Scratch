import './ColoringGallery.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchGalleryEntries } from '../lib/galleryApi.js'

function formatGalleryDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ColoringGallery() {
  const [entries, setEntries] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [activeEntry, setActiveEntry] = useState(null)

  useEffect(() => {
    let cancelled = false

    fetchGalleryEntries()
      .then((nextEntries) => {
        if (!cancelled) {
          setEntries(nextEntries)
          setStatus('ready')
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError.message || 'The gallery could not be loaded.')
          setStatus('error')
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="coloring-gallery-page">
      <header className="gallery-top">
        <div>
          <p className="gallery-kicker">coloring game</p>
          <h1>Coloring gallery</h1>
          <p className="gallery-lead">
            Finished worksheets from people who colored on this site.
          </p>
        </div>
        <div className="gallery-top-actions">
          <Link className="gallery-nav-link" to="/coloring">
            Back to coloring
          </Link>
        </div>
      </header>

      {status === 'loading' && <p className="gallery-status">Loading pages...</p>}
      {status === 'error' && <p className="gallery-status gallery-status-error">{error}</p>}
      {status === 'ready' && entries.length === 0 && (
        <p className="gallery-status">
          No pages yet. Color a worksheet and add the first one.
        </p>
      )}

      {entries.length > 0 && (
        <ul className="gallery-grid">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                className="gallery-card"
                onClick={() => setActiveEntry(entry)}
              >
                <img src={entry.imageUrl} alt={`${entry.worksheetName} by ${entry.name}`} />
                <div className="gallery-card-info">
                  <strong>{entry.name}</strong>
                  <span>{entry.worksheetName}</span>
                  {entry.note && <p>{entry.note}</p>}
                  {entry.createdAt && <time dateTime={entry.createdAt}>{formatGalleryDate(entry.createdAt)}</time>}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {activeEntry && (
        <div className="gallery-lightbox" onClick={() => setActiveEntry(null)}>
          <figure
            className="gallery-lightbox-card"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={activeEntry.imageUrl}
              alt={`${activeEntry.worksheetName} by ${activeEntry.name}`}
            />
            <figcaption>
              <strong>{activeEntry.name}</strong>
              <span>{activeEntry.worksheetName}</span>
              {activeEntry.note && <p>{activeEntry.note}</p>}
              <button type="button" onClick={() => setActiveEntry(null)}>
                Close
              </button>
            </figcaption>
          </figure>
        </div>
      )}
    </main>
  )
}
