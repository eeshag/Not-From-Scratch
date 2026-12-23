import { useEffect, useRef } from 'react'
import scratchKatUrl from '../assets/scratch-kat.webp'

function spawnCats(width, height) {
  const count = width < 640 ? 10 : 18
  const cats = []

  for (let i = 0; i < count; i++) {
    const speed = 5.2 + Math.random() * 7.4
    const angle = Math.random() * Math.PI * 2
    cats.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 58 + Math.random() * 78,
      rot: (Math.random() - 0.5) * 0.5,
      vr: (Math.random() - 0.5) * 0.035,
    })
  }

  return cats
}

export function ScratchKatZoom() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const landing = canvas?.parentElement
    if (!canvas || !landing) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let cancelled = false
    let rafId = 0
    let running = false
    let cats = []
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const w = landing.clientWidth
      const h = landing.clientHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cats = spawnCats(w, h)
    }

    const img = new Image()
    img.decoding = 'async'
    img.src = scratchKatUrl

    const tick = () => {
      if (cancelled || !running) return

      const w = landing.clientWidth
      const h = landing.clientHeight
      const iw = img.naturalWidth
      const ih = img.naturalHeight

      ctx.clearRect(0, 0, w, h)

      if (!iw || !ih) {
        rafId = requestAnimationFrame(tick)
        return
      }

      for (const cat of cats) {
        cat.x += cat.vx
        cat.y += cat.vy
        cat.rot += cat.vr

        const pad = cat.size
        if (cat.x < -pad) cat.x = w + pad
        if (cat.x > w + pad) cat.x = -pad
        if (cat.y < -pad) cat.y = h + pad
        if (cat.y > h + pad) cat.y = -pad

        const dw = cat.size
        const dh = cat.size * (ih / iw)
        ctx.save()
        ctx.translate(cat.x, cat.y)
        ctx.rotate(cat.rot)
        ctx.scale(cat.vx < 0 ? -1 : 1, 1)
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh)
        ctx.restore()
      }

      rafId = requestAnimationFrame(tick)
    }

    const start = () => {
      if (cancelled || running) return
      running = true
      rafId = requestAnimationFrame(tick)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(rafId)
    }

    resize()
    window.addEventListener('resize', resize)

    const timeline = document.getElementById('timeline')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) stop()
        else start()
      },
      { threshold: 0.12 },
    )
    if (timeline) observer.observe(timeline)
    else observer.observe(landing)

    if (img.complete) {
      start()
    } else {
      img.onload = () => {
        if (!cancelled) start()
      }
    }

    return () => {
      cancelled = true
      stop()
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="scratch-kat-zoom"
      aria-hidden="true"
    />
  )
}
