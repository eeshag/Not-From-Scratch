import './CatchingStars.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import spaceDogSprite from '../assets/space-dog.png'
import spaceBackground from '../assets/catching-stars-space-bg.jpg'
import yellowStarSprite from '../assets/cute-yellow-star.png'
import redStarfishSprite from '../assets/cute-red-starfish.png'
import sunSprite from '../assets/cute-sun.png'

const STAGE_WIDTH = 480
const STAGE_HEIGHT = 360
const DOG_HEIGHT = 92
const STAR_SIZE = 54
const STARFISH_SIZE = 52
const SUN_SIZE = 78
const DOG_THRUST = 360
const DOG_MAX_SPEED = 185
const DOG_DRAG = 1.85
const DOG_BOUNCE = 0.45
const DOG_MIN_X = -220
const DOG_MAX_X = 220
const DOG_MIN_Y = -160
const DOG_MAX_Y = 160

const LEVELS = [
  {
    number: 1,
    hint: 'Move the space dog with the arrow keys. Collect every yellow star.',
    dogStart: { x: -195, y: -111 },
    stars: [
      { x: -205, y: 92 },
      { x: -106, y: 13 },
      { x: 103, y: -109 },
      { x: 99, y: 15 },
      { x: -107, y: -110 },
    ],
    starfish: [
      { x: -5, y: 102 },
      { x: 161, y: 135 },
      { x: 2, y: -45 },
    ],
    suns: [{ x: 192, y: -69 }],
  },
  {
    number: 2,
    hint: 'Level 2: Watch out — the red starfish and sun drift through space!',
    dogStart: { x: -195, y: -115 },
    stars: [
      { x: -195, y: 118 },
      { x: -75, y: 115 },
      { x: 115, y: 120 },
      { x: 198, y: 78 },
      { x: 185, y: -118 },
      { x: 45, y: -120 },
      { x: -95, y: 5 },
    ],
    starfish: [
      { x: -135, y: 55, driftX: 0, driftY: 52, speed: 1.15, phase: 0, spin: 0.9 },
      { x: 15, y: 112, driftX: 62, driftY: 0, speed: 1.05, phase: 1.1, spin: -0.85 },
      { x: 145, y: 15, driftX: 0, driftY: 62, speed: 1.25, phase: 2.2, spin: 1.0 },
      { x: -35, y: -110, driftX: 55, driftY: 0, speed: 1.1, phase: 3.4, spin: -0.95 },
      { x: 135, y: -95, driftX: 38, driftY: 28, speed: 1.3, phase: 4.7, spin: 1.1 },
    ],
    suns: [{ x: 25, y: 0, orbitX: 30, orbitY: 24, speed: 0.75, phase: 0 }],
  },
  {
    number: 3,
    hint: 'Level 3: Twin orbiting suns, faster starfish, and drifting stars!',
    dogStart: { x: -200, y: -125 },
    stars: [
      { x: -200, y: 125 },
      { x: -95, y: 125, driftX: 28, driftY: 0, speed: 1.1, phase: 0.4 },
      { x: 2, y: 95, driftX: 0, driftY: 26, speed: 1.25, phase: 1.0 },
      { x: 105, y: 125 },
      { x: 202, y: 95, driftX: 0, driftY: 32, speed: 1.15, phase: 2.3 },
      { x: 202, y: -115 },
      { x: 100, y: -125, driftX: 28, driftY: 0, speed: 1.15, phase: 3.1 },
      { x: 2, y: -12, driftX: 10, driftY: 24, speed: 1.0, phase: 4.5 },
      { x: -95, y: -122 },
    ],
    starfish: [
      { x: -165, y: 20, driftX: 22, driftY: 65, speed: 1.45, phase: 0.2, spin: 1.3 },
      { x: -45, y: 122, driftX: 52, driftY: 14, speed: 1.4, phase: 1.3, spin: -1.25 },
      { x: 55, y: 120, driftX: 52, driftY: 14, speed: 1.5, phase: 3.8, spin: 1.35 },
      { x: 168, y: -10, driftX: 20, driftY: 72, speed: 1.5, phase: 2.1, spin: -1.4 },
      { x: 45, y: -118, driftX: 60, driftY: 14, speed: 1.45, phase: 4.9, spin: 1.3 },
      { x: -48, y: -95, driftX: 46, driftY: 24, speed: 1.55, phase: 5.7, spin: -1.35 },
    ],
    suns: [
      { x: -95, y: 12, orbitX: 20, orbitY: 30, speed: 0.95, phase: 0, spin: 0.5 },
      { x: 100, y: -12, orbitX: 20, orbitY: 30, speed: 0.95, phase: Math.PI, spin: -0.5 },
    ],
  },
]

function createGame(levelIndex = 0) {
  const level = LEVELS[levelIndex] ?? LEVELS[0]

  return {
    levelIndex,
    totalStars: level.stars.length,
    status: 'playing',
    lives: 3,
    starsCaught: 0,
    dog: {
      x: level.dogStart.x,
      y: level.dogStart.y,
      vx: 0,
      vy: 0,
      facing: 1,
      tilt: 0,
      spinVelocity: 0,
    },
    floatTime: 0,
    puffs: [],
    puffCooldown: 0,
    stars: level.stars.map((spot) => {
      const driftX = spot.driftX ?? 0
      const driftY = spot.driftY ?? 0
      const phase = spot.phase ?? 0
      return {
        baseX: spot.x,
        baseY: spot.y,
        x: spot.x + Math.sin(phase) * driftX,
        y: spot.y + Math.cos(phase) * driftY,
        driftX,
        driftY,
        speed: spot.speed ?? 0,
        phase,
        rotation: 0,
        caught: false,
      }
    }),
    starfish: level.starfish.map((spot) => {
      const driftX = spot.driftX ?? 0
      const driftY = spot.driftY ?? 0
      const phase = spot.phase ?? 0
      return {
        baseX: spot.x,
        baseY: spot.y,
        x: spot.x + Math.sin(phase) * driftX,
        y: spot.y + Math.cos(phase) * driftY,
        driftX,
        driftY,
        speed: spot.speed ?? 0,
        phase,
        spin: spot.spin ?? 0,
        rotation: 0,
        gone: false,
      }
    }),
    suns: level.suns.map((spot) => {
      const orbitX = spot.orbitX ?? 0
      const orbitY = spot.orbitY ?? 0
      const phase = spot.phase ?? 0
      return {
        baseX: spot.x,
        baseY: spot.y,
        x: spot.x + Math.cos(phase) * orbitX,
        y: spot.y + Math.sin(phase) * orbitY,
        orbitX,
        orbitY,
        speed: spot.speed ?? 0,
        phase,
        spin: spot.spin ?? 0.45,
        rotation: 0,
      }
    }),
    hurtUntil: 0,
    loseReason: null,
    playTime: 0,
    finishTime: null,
  }
}

const LEVEL_TIMES_KEY = 'catching-stars-level-times'

function emptyLevelTimes() {
  return LEVELS.map(() => null)
}

function loadLevelTimes() {
  try {
    const raw = localStorage.getItem(LEVEL_TIMES_KEY)
    if (!raw) return emptyLevelTimes()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return emptyLevelTimes()
    return LEVELS.map((_, index) => {
      const value = parsed[index]
      return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
    })
  } catch {
    return emptyLevelTimes()
  }
}

function saveLevelTimes(times) {
  try {
    localStorage.setItem(LEVEL_TIMES_KEY, JSON.stringify(times))
  } catch {
    // Ignore storage failures in private mode or full quota.
  }
}

function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  const totalTenths = Math.max(0, Math.round(seconds * 10))
  const minutes = Math.floor(totalTenths / 600)
  const secs = (totalTenths % 600) / 10
  if (minutes === 0) return `${secs.toFixed(1)}s`
  return `${minutes}:${secs.toFixed(1).padStart(4, '0')}`
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the older copy path.
  }

  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    area.remove()
    return copied
  } catch {
    return false
  }
}

function buildShareText(times) {
  const lines = ['Catching Stars results']
  let total = 0
  let completed = 0

  LEVELS.forEach((level, index) => {
    const time = times[index]
    if (time == null) {
      lines.push(`Level ${level.number}: not cleared yet`)
      return
    }
    lines.push(`Level ${level.number}: ${formatTime(time)}`)
    total += time
    completed += 1
  })

  if (completed > 0) {
    lines.push(`Total: ${formatTime(total)}`)
  }

  lines.push(`${window.location.origin}/catching-stars`)
  return lines.join('\n')
}

function toCanvas(x, y, width, height) {
  return [((x + 240) / STAGE_WIDTH) * width, ((180 - y) / STAGE_HEIGHT) * height]
}

function drawSprite(ctx, image, x, y, size, rotation = 0) {
  if (!image) return
  if (!rotation) {
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size)
    return
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.drawImage(image, -size / 2, -size / 2, size, size)
  ctx.restore()
}

function drawCover(ctx, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
}

function loadImage(src, onLoad) {
  const image = new Image()
  image.src = src
  image.onload = () => onLoad(image)
}

function drawDog(ctx, image, x, y, facing, tilt, hurt, scale) {
  if (!image) return
  const height = DOG_HEIGHT * scale
  const width = height * (image.width / image.height)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(facing, 1)
  ctx.globalAlpha = hurt ? 0.45 : 1
  ctx.drawImage(image, -width / 2, -height / 2, width, height)
  ctx.restore()
}

function touchesDog(dogX, dogY, dogRx, dogRy, targetX, targetY, targetR) {
  return Math.hypot((targetX - dogX) / (dogRx + targetR), (targetY - dogY) / (dogRy + targetR)) < 1
}

function drawPuffs(ctx, puffs, width, height, scale) {
  for (const puff of puffs) {
    const progress = puff.age / puff.life
    const alpha = (1 - progress) * 0.55
    const [x, y] = toCanvas(puff.x, puff.y, width, height)
    const radius = puff.size * (0.65 + progress * 0.8) * scale
    ctx.save()
    ctx.fillStyle = `rgba(219, 244, 255, ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

export default function CatchingStars() {
  const canvasRef = useRef(null)
  const boardRef = useRef(null)
  const gameRef = useRef(createGame(0))
  const keysRef = useRef({})
  const dogImageRef = useRef(null)
  const backgroundRef = useRef(null)
  const starImageRef = useRef(null)
  const starfishImageRef = useRef(null)
  const sunImageRef = useRef(null)
  const [hud, setHud] = useState({
    levelIndex: 0,
    totalStars: LEVELS[0].stars.length,
    lives: 3,
    starsCaught: 0,
    status: 'playing',
    loseReason: null,
    playTime: 0,
    finishTime: null,
  })
  const [levelTimes, setLevelTimes] = useState(loadLevelTimes)
  const [shareNote, setShareNote] = useState('')
  const recordedFinishRef = useRef(null)

  const syncHud = useCallback(() => {
    const game = gameRef.current
    setHud({
      levelIndex: game.levelIndex,
      totalStars: game.totalStars,
      lives: game.lives,
      starsCaught: game.starsCaught,
      status: game.status,
      loseReason: game.loseReason,
      playTime: game.playTime,
      finishTime: game.finishTime,
    })
  }, [])

  const startLevel = useCallback(
    (levelIndex) => {
      gameRef.current = createGame(levelIndex)
      recordedFinishRef.current = null
      setShareNote('')
      syncHud()
    },
    [syncHud],
  )

  const resetGame = useCallback(() => {
    startLevel(gameRef.current.levelIndex)
  }, [startLevel])

  useEffect(() => {
    loadImage(spaceDogSprite, (image) => {
      dogImageRef.current = image
    })
    loadImage(spaceBackground, (image) => {
      backgroundRef.current = image
    })
    loadImage(yellowStarSprite, (image) => {
      starImageRef.current = image
    })
    loadImage(redStarfishSprite, (image) => {
      starfishImageRef.current = image
    })
    loadImage(sunSprite, (image) => {
      sunImageRef.current = image
    })
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault()
      }
      keysRef.current[event.key] = true
      if (event.key === 'r' || event.key === 'R') {
        resetGame()
      }
    }
    const onKeyUp = (event) => {
      keysRef.current[event.key] = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [resetGame])

  useEffect(() => {
    const canvas = canvasRef.current
    const board = boardRef.current
    if (!canvas || !board) return undefined

    let frame = 0
    let lastTime = performance.now()
    let running = true

    const tick = (timestamp) => {
      if (!running) return
      try {
        const { clientWidth, clientHeight } = board
        const pixelRatio = window.devicePixelRatio || 1
        const width = Math.max(1, Math.floor(clientWidth * pixelRatio))
        const height = Math.max(1, Math.floor(clientHeight * pixelRatio))
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
        }

        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const elapsed = Math.min(0.05, (timestamp - lastTime) / 1000)
        lastTime = timestamp
        const game = gameRef.current
        const stageScale = Math.min(clientWidth / STAGE_WIDTH, clientHeight / STAGE_HEIGHT)
        game.floatTime += elapsed

        if (game.status === 'playing') {
          game.playTime += elapsed
          let dx = 0
          let dy = 0
          if (keysRef.current.ArrowLeft) dx -= 1
          if (keysRef.current.ArrowRight) dx += 1
          if (keysRef.current.ArrowUp) dy += 1
          if (keysRef.current.ArrowDown) dy -= 1

          game.puffCooldown = Math.max(0, game.puffCooldown - elapsed)

          if (dx || dy) {
            const length = Math.hypot(dx, dy)
            const nx = dx / length
            const ny = dy / length
            game.dog.vx += nx * DOG_THRUST * elapsed
            game.dog.vy += ny * DOG_THRUST * elapsed
            if (dx) game.dog.facing = dx > 0 ? 1 : -1

            if (game.puffCooldown <= 0) {
              game.puffCooldown = 0.055
              game.puffs.push({
                x: game.dog.x - nx * 24 + (Math.random() - 0.5) * 10,
                y: game.dog.y - ny * 24 + (Math.random() - 0.5) * 10,
                vx: -nx * (35 + Math.random() * 25) + game.dog.vx * 0.2,
                vy: -ny * (35 + Math.random() * 25) + game.dog.vy * 0.2,
                size: 2.5 + Math.random() * 2.8,
                age: 0,
                life: 0.42 + Math.random() * 0.18,
              })
            }
          }

          const damping = Math.exp(-DOG_DRAG * elapsed)
          game.dog.vx *= damping
          game.dog.vy *= damping

          const currentSpeed = Math.hypot(game.dog.vx, game.dog.vy)
          if (currentSpeed > DOG_MAX_SPEED) {
            const ratio = DOG_MAX_SPEED / currentSpeed
            game.dog.vx *= ratio
            game.dog.vy *= ratio
          } else if (!dx && !dy && currentSpeed < 0.6) {
            game.dog.vx = 0
            game.dog.vy = 0
          }

          game.dog.x += game.dog.vx * elapsed
          game.dog.y += game.dog.vy * elapsed

          if (game.dog.x < DOG_MIN_X) {
            game.dog.x = DOG_MIN_X
            if (game.dog.vx < 0) game.dog.vx = -game.dog.vx * DOG_BOUNCE
          } else if (game.dog.x > DOG_MAX_X) {
            game.dog.x = DOG_MAX_X
            if (game.dog.vx > 0) game.dog.vx = -game.dog.vx * DOG_BOUNCE
          }

          if (game.dog.y < DOG_MIN_Y) {
            game.dog.y = DOG_MIN_Y
            if (game.dog.vy < 0) game.dog.vy = -game.dog.vy * DOG_BOUNCE
          } else if (game.dog.y > DOG_MAX_Y) {
            game.dog.y = DOG_MAX_Y
            if (game.dog.vy > 0) game.dog.vy = -game.dog.vy * DOG_BOUNCE
          }

          const floatSway = Math.sin(game.floatTime * 1.7) * 0.1
          const moveTilt = Math.max(
            -0.36,
            Math.min(0.36, game.dog.vx * 0.0007 - game.dog.vy * game.dog.facing * 0.0018),
          )
          const targetTilt = moveTilt + floatSway
          let tiltDiff = targetTilt - game.dog.tilt
          while (tiltDiff > Math.PI) tiltDiff -= Math.PI * 2
          while (tiltDiff < -Math.PI) tiltDiff += Math.PI * 2
          game.dog.tilt += tiltDiff * Math.min(1, elapsed * 5.5) + game.dog.spinVelocity * elapsed
          game.dog.spinVelocity *= Math.exp(-4.2 * elapsed)

          const puffDamping = Math.exp(-2.2 * elapsed)
          for (const puff of game.puffs) {
            puff.age += elapsed
            puff.x += puff.vx * elapsed
            puff.y += puff.vy * elapsed
            puff.vx *= puffDamping
            puff.vy *= puffDamping
          }
          game.puffs = game.puffs.filter((puff) => puff.age < puff.life)

          for (const star of game.stars) {
            if (star.caught) continue
            if (star.driftX || star.driftY) {
              const angle = game.floatTime * star.speed + star.phase
              star.x = star.baseX + Math.sin(angle) * star.driftX
              star.y = star.baseY + Math.cos(angle) * star.driftY
              star.rotation = Math.sin(game.floatTime * 2 + star.phase) * 0.16
            }
          }

          for (const starfish of game.starfish) {
            if (starfish.gone) continue
            if (starfish.driftX || starfish.driftY) {
              const angle = game.floatTime * starfish.speed + starfish.phase
              starfish.x = starfish.baseX + Math.sin(angle) * starfish.driftX
              starfish.y = starfish.baseY + Math.cos(angle) * starfish.driftY
              starfish.rotation = game.floatTime * starfish.spin
            }
          }

          for (const sun of game.suns) {
            if (sun.orbitX || sun.orbitY) {
              const angle = game.floatTime * sun.speed + sun.phase
              sun.x = sun.baseX + Math.cos(angle) * sun.orbitX
              sun.y = sun.baseY + Math.sin(angle) * sun.orbitY
              sun.rotation = game.floatTime * sun.spin
            }
          }

          const bobX = Math.cos(game.floatTime * 1.25) * 2
          const bobY = Math.sin(game.floatTime * 2.15) * 4.5
          const [dogCanvasX, dogCanvasY] = toCanvas(
            game.dog.x + bobX,
            game.dog.y + bobY,
            clientWidth,
            clientHeight,
          )
          const dogDrawnHeight = DOG_HEIGHT * stageScale
          const dogAspect = dogImageRef.current
            ? dogImageRef.current.width / dogImageRef.current.height
            : 0.84
          const dogDrawnWidth = dogDrawnHeight * dogAspect
          const dogRx = dogDrawnWidth * 0.43
          const dogRy = dogDrawnHeight * 0.47
          const starRadius = STAR_SIZE * stageScale * 0.46
          const starfishRadius = STARFISH_SIZE * stageScale * 0.43
          const sunRadius = SUN_SIZE * stageScale * 0.44

          for (const star of game.stars) {
            if (star.caught) continue
            const [starX, starY] = toCanvas(star.x, star.y, clientWidth, clientHeight)
            if (touchesDog(dogCanvasX, dogCanvasY, dogRx, dogRy, starX, starY, starRadius)) {
              star.caught = true
              game.starsCaught += 1
            }
          }

          if (timestamp > game.hurtUntil) {
            for (const starfish of game.starfish) {
              if (starfish.gone) continue
              const [starfishX, starfishY] = toCanvas(
                starfish.x,
                starfish.y,
                clientWidth,
                clientHeight,
              )
              if (
                touchesDog(
                  dogCanvasX,
                  dogCanvasY,
                  dogRx,
                  dogRy,
                  starfishX,
                  starfishY,
                  starfishRadius,
                )
              ) {
                starfish.gone = true
                game.lives -= 1
                game.hurtUntil = timestamp + 700
                const knockX = game.dog.x - starfish.x
                const knockY = game.dog.y - starfish.y
                const knockLen = Math.hypot(knockX, knockY) || 1
                game.dog.vx = (knockX / knockLen) * 115
                game.dog.vy = (knockY / knockLen) * 115
                game.dog.spinVelocity = game.dog.facing * 8.5
                if (game.lives <= 0) game.loseReason = 'stars'
                break
              }
            }
          }

          for (const sun of game.suns) {
            const [sunCanvasX, sunCanvasY] = toCanvas(sun.x, sun.y, clientWidth, clientHeight)
            if (
              touchesDog(dogCanvasX, dogCanvasY, dogRx, dogRy, sunCanvasX, sunCanvasY, sunRadius)
            ) {
              game.lives = 0
              game.loseReason = 'sun'
              break
            }
          }

          if (game.starsCaught >= game.totalStars) {
            game.status = 'won'
            game.finishTime = game.playTime
          } else if (game.lives <= 0) {
            game.status = 'lost'
          }

          if (game.status !== 'playing') {
            syncHud()
          } else {
            setHud((current) => {
              const playTime = Math.round(game.playTime * 10) / 10
              return current.lives === game.lives &&
                current.starsCaught === game.starsCaught &&
                current.levelIndex === game.levelIndex &&
                current.totalStars === game.totalStars &&
                current.playTime === playTime
                ? current
                : {
                    levelIndex: game.levelIndex,
                    totalStars: game.totalStars,
                    lives: game.lives,
                    starsCaught: game.starsCaught,
                    status: game.status,
                    loseReason: game.loseReason,
                    playTime,
                    finishTime: game.finishTime,
                  }
            })
          }
        }

        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
        if (backgroundRef.current) {
          drawCover(ctx, backgroundRef.current, clientWidth, clientHeight)
        } else {
          ctx.fillStyle = '#12082e'
          ctx.fillRect(0, 0, clientWidth, clientHeight)
        }

        for (const sun of game.suns) {
          const [sunX, sunY] = toCanvas(sun.x, sun.y, clientWidth, clientHeight)
          drawSprite(ctx, sunImageRef.current, sunX, sunY, SUN_SIZE * stageScale, sun.rotation)
        }

        for (const star of game.stars) {
          if (star.caught) continue
          const [x, y] = toCanvas(star.x, star.y, clientWidth, clientHeight)
          drawSprite(ctx, starImageRef.current, x, y, STAR_SIZE * stageScale, star.rotation)
        }

        for (const starfish of game.starfish) {
          if (starfish.gone) continue
          const [x, y] = toCanvas(starfish.x, starfish.y, clientWidth, clientHeight)
          drawSprite(
            ctx,
            starfishImageRef.current,
            x,
            y,
            STARFISH_SIZE * stageScale,
            starfish.rotation,
          )
        }

        drawPuffs(ctx, game.puffs, clientWidth, clientHeight, stageScale)

        if (game.status !== 'lost') {
          const bobX = Math.cos(game.floatTime * 1.25) * 2
          const bobY = Math.sin(game.floatTime * 2.15) * 4.5
          const [dogX, dogY] = toCanvas(
            game.dog.x + bobX,
            game.dog.y + bobY,
            clientWidth,
            clientHeight,
          )
          drawDog(
            ctx,
            dogImageRef.current,
            dogX,
            dogY,
            game.dog.facing,
            game.dog.tilt,
            timestamp < game.hurtUntil,
            stageScale,
          )
        }

        if (game.status !== 'playing') {
          ctx.fillStyle = 'rgba(6, 10, 28, 0.55)'
          ctx.fillRect(0, 0, clientWidth, clientHeight)
        }
      } finally {
        if (running) frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => {
      running = false
      cancelAnimationFrame(frame)
    }
  }, [syncHud])

  useEffect(() => {
    if (hud.status !== 'won' || hud.finishTime == null) return
    const stamp = `${hud.levelIndex}:${hud.finishTime}`
    if (recordedFinishRef.current === stamp) return
    recordedFinishRef.current = stamp
    setLevelTimes((current) => {
      if (current[hud.levelIndex] === hud.finishTime) return current
      const next = current.map((value, index) =>
        index === hud.levelIndex ? hud.finishTime : value,
      )
      saveLevelTimes(next)
      return next
    })
  }, [hud.status, hud.levelIndex, hud.finishTime])

  const holdKey = (key, isDown) => {
    keysRef.current[key] = isDown
  }

  const shareTimes = levelTimes.map((time, index) =>
    hud.status === 'won' && index === hud.levelIndex && hud.finishTime != null
      ? hud.finishTime
      : time,
  )

  const shareResults = async () => {
    const text = buildShareText(shareTimes)
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Catching Stars results',
          text,
        })
        setShareNote('Shared!')
        return
      }
    } catch (error) {
      if (error?.name === 'AbortError') return
    }

    const copied = await copyText(text)
    setShareNote(copied ? 'Results copied!' : text)
  }

  const currentLevel = LEVELS[hud.levelIndex] ?? LEVELS[0]
  const hasNextLevel = hud.levelIndex < LEVELS.length - 1
  const hasAnyLevelTime = shareTimes.some((time) => time != null)
  const completedCount = shareTimes.filter((time) => time != null).length
  const totalClearTime = shareTimes.reduce((sum, time) => sum + (time ?? 0), 0)

  return (
    <main className="stars-page">
      <section className="stars-hud" aria-label="Catching Stars status">
        <div>
          <h1>Catching Stars</h1>
          <p>{currentLevel.hint}</p>
        </div>
        <div className="stars-stats">
          <div className="stars-levels" role="group" aria-label="Select level">
            {LEVELS.map((level, index) => (
              <button
                key={level.number}
                type="button"
                className={`stars-level-btn${hud.levelIndex === index ? ' is-active' : ''}`}
                aria-pressed={hud.levelIndex === index}
                onClick={() => startLevel(index)}
              >
                Level {level.number}
              </button>
            ))}
          </div>
          <p>
            Lives left <strong>{hud.lives}</strong>
          </p>
          <p>
            Stars caught <strong>{hud.starsCaught}</strong> / {hud.totalStars}
          </p>
          <p>
            Time <strong>{formatTime(hud.status === 'won' ? hud.finishTime : hud.playTime)}</strong>
          </p>
          <button type="button" className="stars-reset" onClick={resetGame}>
            Reset
          </button>
          {hasAnyLevelTime && (
            <button type="button" className="stars-share" onClick={shareResults}>
              Share results
            </button>
          )}
          {shareNote && hud.status === 'playing' && (
            <p className="stars-share-note stars-share-note-hud">{shareNote}</p>
          )}
        </div>
      </section>

      <div className="stars-board" ref={boardRef}>
        <canvas className="stars-canvas" ref={canvasRef} />
        {hud.status !== 'playing' && (
          <div
            className={`stars-end stars-end-${hud.status}${
              hud.status === 'lost'
                ? ` stars-end-${hud.loseReason === 'sun' ? 'sun' : 'starfish'}`
                : ''
            }`}
            role="dialog"
            aria-live="polite"
          >
            <div className="stars-end-sparkles" aria-hidden="true">
              {Array.from({ length: 16 }, (_, index) => (
                <span key={index} style={{ '--spark': index }} />
              ))}
            </div>
            <div className="stars-end-card">
              {hud.status === 'won' ? (
                <>
                  <p className="stars-end-kicker">
                    {hasNextLevel ? `Level ${currentLevel.number} complete` : 'Mission complete'}
                  </p>
                  <div className="stars-end-hero">
                    <div className="stars-end-stars" aria-hidden="true">
                      {Array.from({ length: hud.totalStars }, (_, index) => {
                        const t = hud.totalStars > 1 ? (index / (hud.totalStars - 1)) * 2 - 1 : 0
                        return (
                          <img
                            key={index}
                            src={yellowStarSprite}
                            alt=""
                            style={{
                              '--star': index,
                              left: `calc(${50 + t * 41}% - 12px)`,
                              top: `${-6 + t * t * 34}%`,
                            }}
                          />
                        )
                      })}
                    </div>
                    <img className="stars-end-dog" src={spaceDogSprite} alt="" />
                  </div>
                  <h2>{hasNextLevel ? `Level ${currentLevel.number} clear!` : 'You win!'}</h2>
                  <p>
                    {hasNextLevel
                      ? `You caught all ${hud.totalStars} stars. Ready for Level ${currentLevel.number + 1}?`
                      : `You cleared Level ${currentLevel.number} and caught all ${hud.totalStars} stars.`}
                  </p>
                  <div className="stars-end-score">
                    <span>
                      Stars <strong>{hud.totalStars} / {hud.totalStars}</strong>
                    </span>
                    <span>
                      Lives left <strong>{hud.lives}</strong>
                    </span>
                    <span>
                      Time <strong>{formatTime(hud.finishTime)}</strong>
                    </span>
                  </div>
                  <ul className="stars-end-times" aria-label="Level clear times">
                    {LEVELS.map((level, index) => (
                      <li key={level.number}>
                        L{level.number} <strong>{formatTime(shareTimes[index])}</strong>
                      </li>
                    ))}
                  </ul>
                  {completedCount > 1 && (
                    <p className="stars-end-total">
                      Total <strong>{formatTime(totalClearTime)}</strong>
                    </p>
                  )}
                  <div className="stars-end-actions">
                    {hasNextLevel ? (
                      <>
                        <button
                          type="button"
                          className="stars-end-again"
                          onClick={() => startLevel(hud.levelIndex + 1)}
                        >
                          Next level
                        </button>
                        <button
                          type="button"
                          className="stars-end-secondary"
                          onClick={resetGame}
                        >
                          Replay Level {currentLevel.number}
                        </button>
                        <button
                          type="button"
                          className="stars-end-share"
                          onClick={shareResults}
                        >
                          Share results
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="stars-end-again"
                          onClick={() => startLevel(0)}
                        >
                          Play from Level 1
                        </button>
                        <button
                          type="button"
                          className="stars-end-secondary"
                          onClick={resetGame}
                        >
                          Replay Level {currentLevel.number}
                        </button>
                        <button
                          type="button"
                          className="stars-end-share"
                          onClick={shareResults}
                        >
                          Share results
                        </button>
                      </>
                    )}
                  </div>
                  {shareNote && <p className="stars-share-note">{shareNote}</p>}
                </>
              ) : (
                <>
                  <p className="stars-end-kicker">
                    {hud.loseReason === 'sun' ? 'Too close' : 'Out of lives'}
                  </p>
                  <div className="stars-end-hero">
                    <img
                      className="stars-end-icon"
                      src={hud.loseReason === 'sun' ? sunSprite : redStarfishSprite}
                      alt=""
                    />
                  </div>
                  <h2>Game over</h2>
                  <p>
                    {hud.loseReason === 'sun'
                      ? 'The sun took all your lives.'
                      : 'The red stars used up your lives.'}
                  </p>
                  <div className="stars-end-score">
                    <span>
                      Level <strong>{currentLevel.number}</strong>
                    </span>
                    <span>
                      Stars <strong>{hud.starsCaught} / {hud.totalStars}</strong>
                    </span>
                    <span>
                      Lives left <strong>0</strong>
                    </span>
                  </div>
                  <div className="stars-end-actions">
                    <button type="button" className="stars-end-again" onClick={resetGame}>
                      Try again
                    </button>
                    {hud.levelIndex > 0 && (
                      <button
                        type="button"
                        className="stars-end-secondary"
                        onClick={() => startLevel(0)}
                      >
                        Level 1
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="stars-pad" aria-label="On-screen arrows">
        <button type="button" onPointerDown={() => holdKey('ArrowUp', true)} onPointerUp={() => holdKey('ArrowUp', false)} onPointerLeave={() => holdKey('ArrowUp', false)}>
          Up
        </button>
        <div>
          <button type="button" onPointerDown={() => holdKey('ArrowLeft', true)} onPointerUp={() => holdKey('ArrowLeft', false)} onPointerLeave={() => holdKey('ArrowLeft', false)}>
            Left
          </button>
          <button type="button" onPointerDown={() => holdKey('ArrowDown', true)} onPointerUp={() => holdKey('ArrowDown', false)} onPointerLeave={() => holdKey('ArrowDown', false)}>
            Down
          </button>
          <button type="button" onPointerDown={() => holdKey('ArrowRight', true)} onPointerUp={() => holdKey('ArrowRight', false)} onPointerLeave={() => holdKey('ArrowRight', false)}>
            Right
          </button>
        </div>
      </div>
    </main>
  )
}
