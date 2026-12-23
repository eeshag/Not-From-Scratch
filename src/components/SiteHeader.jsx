import './SiteHeader.css'
import { useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4.4 11.1 12 4.6l7.6 6.5V20a1.2 1.2 0 0 1-1.2 1.2h-4.2v-6.1h-4.4v6.1H5.6A1.2 1.2 0 0 1 4.4 20v-8.9Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function SiteHeader() {
  const { pathname } = useLocation()
  const showHeader = pathname === '/'

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('no-site-header', !showHeader)
    return () => {
      document.documentElement.classList.remove('no-site-header')
    }
  }, [showHeader])

  if (!showHeader) {
    return (
      <Link className="site-home" to="/" aria-label="Home">
        <HomeIcon />
      </Link>
    )
  }

  return (
    <header className="site-header">
      <Link className="site-info" to="/about" aria-label="About this website">
        i
      </Link>
    </header>
  )
}
