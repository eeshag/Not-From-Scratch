import './SiteHeader.css'
import { Link, useLocation } from 'react-router-dom'
import logoImage from '../assets/not-from-scratch-banner.png'

export function SiteHeader() {
  const { pathname } = useLocation()
  const showInfo = pathname === '/'

  return (
    <header className="site-header">
      <Link className="site-logo" to="/" aria-label="Not From Scratch home">
        <img src={logoImage} alt="Not From Scratch" />
      </Link>
      {showInfo ? (
        <Link className="site-info" to="/about" aria-label="About this website">
          Info
        </Link>
      ) : null}
    </header>
  )
}
