import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SiteHeader } from './components/SiteHeader.jsx'
import HomePage from './pages/HomePage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import DrawingGame from './pages/DrawingGame.jsx'
import ColoringGame from './pages/ColoringGame.jsx'
import ColoringGallery from './pages/ColoringGallery.jsx'
import Spirograph from './pages/Spirograph.jsx'
import CatchingStars from './pages/CatchingStars.jsx'
import CollectGame from './pages/CollectGame.jsx'

function App() {
  return (
    <BrowserRouter>
      <SiteHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/drawing" element={<DrawingGame />} />
        <Route path="/coloring" element={<ColoringGame />} />
        <Route path="/gallery" element={<ColoringGallery />} />
        <Route path="/spirograph" element={<Spirograph />} />
        <Route path="/catching-stars" element={<CatchingStars />} />
        <Route path="/collect" element={<CollectGame />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
