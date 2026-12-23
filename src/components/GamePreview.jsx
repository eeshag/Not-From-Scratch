import { useEffect, useRef } from 'react'
import { COLORING_WORKSHEETS } from '../data/coloringWorksheets.js'
import spaceDogSprite from '../assets/space-dog.png'
import spaceBackground from '../assets/catching-stars-space-bg.jpg'
import yellowStarSprite from '../assets/cute-yellow-star.png'
import redStarfishSprite from '../assets/cute-red-starfish.png'
import sunSprite from '../assets/cute-sun.png'
import collectCat from '../assets/collect-cat.png'
import collectFox from '../assets/collect-fox.png'
import collectGarden from '../assets/collect-bg-garden.png'
import collectRuby from '../assets/collect-gem-ruby.png'
import collectBomb from '../assets/collect-bomb.png'

const HAPPY_CAT = COLORING_WORKSHEETS.find((sheet) => sheet.id === 'happy-cat')

const CAT_COLORS = {
  'cat-bg': '#fff7ed',
  'cat-rug': '#fdba74',
  'cat-tail': '#fb923c',
  'cat-body': '#fb923c',
  'cat-belly': '#ffedd5',
  'paw-left': '#fdba74',
  'paw-right': '#fdba74',
  'cat-collar': '#7c3aed',
  'cat-bell': '#facc15',
  'ear-left-outer': '#fb923c',
  'ear-left-inner': '#fda4af',
  'ear-right-outer': '#fb923c',
  'ear-right-inner': '#fda4af',
  'cat-head': '#fb923c',
  'cheek-left': '#fda4af',
  'cheek-right': '#fda4af',
  'cat-nose': '#9f1239',
  'yarn-ball': '#a78bfa',
  'heart-left': '#fb7185',
  'heart-right': '#fb7185',
}

const DRAW_COLORS = ['#e945a9', '#7c3aed', '#0ea5e9', '#f59e0b', '#22c55e']

function gcd(a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    const next = x % y
    x = y
    y = next
  }
  return x || 1
}

function curveSettings(sides, edges, distance) {
  const fixedTeeth = Math.max(3, Math.round(sides))
  let rollingTeeth = Math.max(1, Math.round(edges))
  if (rollingTeeth >= fixedTeeth) {
    rollingTeeth = fixedTeeth - 1
  }
  const pen = (distance / 100) * rollingTeeth
  const turns = rollingTeeth / gcd(fixedTeeth, rollingTeeth)
  return { fixedTeeth, rollingTeeth, pen, turns }
}

function pointAt(settings, t, cx, cy, scale) {
  const { fixedTeeth: radius, rollingTeeth: roller, pen } = settings
  const ratio = (radius - roller) / roller
  const x = (radius - roller) * Math.cos(t) + pen * Math.cos(ratio * t)
  const y = (radius - roller) * Math.sin(t) - pen * Math.sin(ratio * t)
  return [cx + x * scale, cy + y * scale]
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

function drawCover(ctx, image, width, height) {
  if (!image) {
    ctx.fillStyle = '#071433'
    ctx.fillRect(0, 0, width, height)
    return
  }
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
}

function drawSprite(ctx, image, x, y, size, rotation = 0) {
  if (!image) return
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.drawImage(image, -size / 2, -size / 2, size, size)
  ctx.restore()
}

function heartPoint(t, cx, cy, scale) {
  const x = 16 * Math.sin(t) ** 3
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
  return [cx + x * scale, cy + y * scale]
}

function drawCatchingStars(ctx, width, height, time, images) {
  drawCover(ctx, images.space, width, height)

  const starSize = Math.max(18, height * 0.28)
  const dogHeight = Math.max(42, height * 0.72)
  const hazardSize = Math.max(20, height * 0.3)
  const loop = (time / 1000) % 7
  const travel = Math.min(1, loop / 5.4)
  const dogX = width * (0.08 + travel * 0.84)
  const dogY = height * (0.58 + Math.sin(loop * 3.1) * 0.16)
  const facing = 1

  const stars = [
    { x: 0.22, y: 0.32 },
    { x: 0.4, y: 0.7 },
    { x: 0.58, y: 0.28 },
    { x: 0.74, y: 0.66 },
  ]

  for (const star of stars) {
    const sx = width * star.x
    const sy = height * star.y
    const caught = dogX > sx + starSize * 0.15
    if (caught) continue
    const bob = Math.sin(time / 280 + star.x * 8) * 3
    drawSprite(ctx, images.star, sx, sy + bob, starSize, Math.sin(time / 500 + star.y) * 0.12)
  }

  drawSprite(
    ctx,
    images.starfish,
    width * 0.5,
    height * (0.22 + Math.sin(time / 420) * 0.08),
    hazardSize,
    time / 700,
  )
  drawSprite(ctx, images.sun, width * 0.88, height * 0.3, hazardSize * 1.15, time / 1400)

  if (images.dog) {
    const dogWidth = dogHeight * (images.dog.width / images.dog.height)
    ctx.save()
    ctx.translate(dogX, dogY)
    ctx.rotate(Math.sin(loop * 4) * 0.12)
    ctx.scale(facing, 1)
    ctx.drawImage(images.dog, -dogWidth / 2, -dogHeight / 2, dogWidth, dogHeight)
    ctx.restore()
  }
}

function drawDrawingPreview(ctx, width, height, time) {
  ctx.fillStyle = '#fff1f8'
  ctx.fillRect(0, 0, width, height)

  const loop = (time / 1000) % 5.2
  const progress = Math.min(1, loop / 3.6)
  const samples = 180
  const scale = height * 0.028
  const centers = [width * 0.28, width * 0.5, width * 0.72]

  centers.forEach((cx, shapeIndex) => {
    const localProgress = Math.max(0, Math.min(1, progress * 1.35 - shapeIndex * 0.18))
    const localVisible = Math.max(2, Math.floor(localProgress * samples))
    ctx.strokeStyle = DRAW_COLORS[shapeIndex % DRAW_COLORS.length]
    ctx.lineWidth = Math.max(2.4, height * 0.035)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i <= localVisible; i += 1) {
      const t = (i / samples) * Math.PI * 2
      const [x, y] = heartPoint(t, cx, height * 0.52, scale * (shapeIndex === 1 ? 1.15 : 0.92))
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()

    if (localProgress > 0 && localProgress < 1) {
      const t = localProgress * Math.PI * 2
      const [px, py] = heartPoint(t, cx, height * 0.52, scale * (shapeIndex === 1 ? 1.15 : 0.92))
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.arc(px, py, Math.max(3, height * 0.035), 0, Math.PI * 2)
      ctx.fill()
    }
  })

  if (progress >= 1) {
    ctx.globalAlpha = 0.18 + Math.sin(time / 180) * 0.05
    ctx.fillStyle = '#e945a9'
    ctx.beginPath()
    ctx.arc(width * 0.5, height * 0.52, height * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

function drawColoringPreview(ctx, width, height, time) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  if (!HAPPY_CAT) return

  const scale = (height * 1.08) / HAPPY_CAT.height
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  ctx.translate(-HAPPY_CAT.width / 2, -HAPPY_CAT.height / 2)

  const loop = (time / 1000) % 6.4
  const fillCount = Math.min(
    HAPPY_CAT.regions.length,
    Math.floor((loop / 4.6) * HAPPY_CAT.regions.length),
  )

  HAPPY_CAT.regions.forEach((region, index) => {
    const path = new Path2D(region.path)
    ctx.fillStyle = index < fillCount ? CAT_COLORS[region.id] || '#fde68a' : '#ffffff'
    ctx.fill(path)
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 3.2
    ctx.stroke(path)
  })

  ctx.fillStyle = '#18181b'
  ctx.strokeStyle = '#18181b'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  for (const detail of HAPPY_CAT.details) {
    const path = new Path2D(detail.path)
    if (detail.type === 'fill') ctx.fill(path)
    else ctx.stroke(path)
  }

  ctx.restore()
}

function drawCollectPreview(ctx, width, height, time, images) {
  drawCover(ctx, images.garden, width, height)

  const items = [
    { x: 0.28, y: 0.38, sprite: 'ruby' },
    { x: 0.72, y: 0.58, sprite: 'bomb' },
  ]

  const loop = (time / 1000) % 6.2
  const travel = Math.min(1, loop / 5)
  const playerX = width * (0.1 + travel * 0.8)
  const playerY = height * (0.62 + Math.sin(loop * 2.6) * 0.12)
  const itemSize = Math.max(18, height * 0.28)
  const playerSize = Math.max(40, height * 0.7)

  for (const item of items) {
    const ix = width * item.x
    const iy = height * item.y + Math.sin(time / 260 + item.x * 9) * 3
    if (playerX > ix + itemSize * 0.1) continue
    drawSprite(ctx, images[item.sprite], ix, iy, itemSize, Math.sin(time / 480 + item.y) * 0.1)
  }

  const sprite = travel > 0.55 ? images.fox : images.cat
  if (sprite) {
    const playerWidth = playerSize * (sprite.width / sprite.height)
    ctx.save()
    ctx.translate(playerX, playerY)
    ctx.drawImage(sprite, -playerWidth / 2, -playerSize / 2, playerWidth, playerSize)
    ctx.restore()
  }
}

function drawSpirographPreview(ctx, width, height, time) {
  ctx.fillStyle = '#f3fbe8'
  ctx.fillRect(0, 0, width, height)

  const patterns = [
    { sides: 36, edges: 13, distance: 80 },
    { sides: 28, edges: 9, distance: 70 },
    { sides: 42, edges: 17, distance: 88 },
  ]
  const loop = (time / 1000) % 9
  const pattern = patterns[Math.floor(loop / 3) % patterns.length]
  const progress = Math.min(1, (loop % 3) / 2.2)
  const settings = curveSettings(pattern.sides, pattern.edges, pattern.distance)
  const samples = Math.max(360, Math.ceil(settings.turns * 420))
  const visible = Math.max(2, Math.floor(progress * samples))
  const centers = [width * 0.22, width * 0.5, width * 0.78]

  ctx.lineWidth = 1.6
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  centers.forEach((cx, index) => {
    const local = curveSettings(
      pattern.sides - index * 4,
      Math.max(3, pattern.edges - index * 2),
      pattern.distance,
    )
    const localReach = Math.abs(local.fixedTeeth - local.rollingTeeth) + Math.abs(local.pen)
    const localScale = (Math.min(width * 0.2, height * 0.4)) / Math.max(localReach, 0.001)
    let [previousX, previousY] = pointAt(local, 0, cx, height / 2, localScale)
    for (let i = 1; i <= visible; i += 1) {
      const angle = (i / samples) * local.turns * Math.PI * 2
      const [x, y] = pointAt(local, angle, cx, height / 2, localScale)
      ctx.strokeStyle = `hsl(${(i / samples) * 320 + index * 40} 72% 38%)`
      ctx.beginPath()
      ctx.moveTo(previousX, previousY)
      ctx.lineTo(x, y)
      ctx.stroke()
      previousX = x
      previousY = y
    }
  })
}

export function GamePreview({ gameId, active }) {
  const canvasRef = useRef(null)
  const activeRef = useRef(active)
  const startRef = useRef(() => {})
  const stopRef = useRef(() => {})

  useEffect(() => {
    activeRef.current = active
    if (active) startRef.current()
    else stopRef.current()
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    const panel = canvas?.parentElement
    if (!canvas || !panel) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let cancelled = false
    let rafId = 0
    let images = {}
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const w = Math.max(1, panel.clientWidth)
      const h = Math.max(1, panel.clientHeight)
      const nextWidth = Math.floor(w * dpr)
      const nextHeight = Math.floor(h * dpr)
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth
        canvas.height = nextHeight
      }
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (activeRef.current) drawFrame(performance.now())
    }

    const drawFrame = (time) => {
      const w = panel.clientWidth
      const h = panel.clientHeight
      ctx.clearRect(0, 0, w, h)

      if (gameId === 'catching-stars') drawCatchingStars(ctx, w, h, time, images)
      else if (gameId === 'drawing') drawDrawingPreview(ctx, w, h, time)
      else if (gameId === 'coloring') drawColoringPreview(ctx, w, h, time)
      else if (gameId === 'collect') drawCollectPreview(ctx, w, h, time, images)
      else drawSpirographPreview(ctx, w, h, time)
    }

    const tick = (time) => {
      if (cancelled) return
      if (!activeRef.current) {
        rafId = 0
        return
      }
      drawFrame(time)
      rafId = requestAnimationFrame(tick)
    }

    const start = () => {
      if (cancelled || !activeRef.current) return
      drawFrame(performance.now())
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    const stop = () => {
      cancelAnimationFrame(rafId)
      rafId = 0
    }

    startRef.current = start
    stopRef.current = stop
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(panel)

    if (gameId === 'catching-stars') {
      Promise.all([
        loadImage(spaceBackground),
        loadImage(spaceDogSprite),
        loadImage(yellowStarSprite),
        loadImage(redStarfishSprite),
        loadImage(sunSprite),
      ]).then(([space, dog, star, starfish, sun]) => {
        if (cancelled) return
        images = { space, dog, star, starfish, sun }
        if (activeRef.current) start()
      })
    }

    if (gameId === 'collect') {
      Promise.all([
        loadImage(collectGarden),
        loadImage(collectCat),
        loadImage(collectFox),
        loadImage(collectRuby),
        loadImage(collectBomb),
      ]).then(([garden, cat, fox, ruby, bomb]) => {
        if (cancelled) return
        images = { garden, cat, fox, ruby, bomb }
        if (activeRef.current) start()
      })
    }

    if (activeRef.current) start()

    return () => {
      cancelled = true
      startRef.current = () => {}
      stopRef.current = () => {}
      cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [gameId])

  return <canvas ref={canvasRef} className="timeline-preview" aria-hidden="true" />
}
