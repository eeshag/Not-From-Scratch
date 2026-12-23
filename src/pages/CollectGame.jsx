import './CollectGame.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import foxSprite from '../assets/collect-fox.png'
import catSprite from '../assets/collect-cat.png'
import bunnySprite from '../assets/collect-bunny.png'
import frogSprite from '../assets/collect-frog.png'
import penguinSprite from '../assets/collect-penguin.png'
import owlSprite from '../assets/collect-owl.png'
import gemRuby from '../assets/collect-gem-ruby.png'
import gemAmethyst from '../assets/collect-gem-amethyst.png'
import gemRose from '../assets/collect-gem-rose.png'
import gemSapphire from '../assets/collect-gem-sapphire.png'
import gemPearl from '../assets/collect-gem-pearl.png'
import snackSprite from '../assets/collect-snack.png'
import berrySprite from '../assets/collect-berry.png'
import pizzaSprite from '../assets/collect-pizza.png'
import gummySprite from '../assets/collect-gummy.png'
import treasureSprite from '../assets/collect-treasure.png'
import bombSprite from '../assets/collect-bomb.png'
import gardenBg from '../assets/collect-bg-garden.png'
import groveBg from '../assets/collect-bg-grove.png'
import picnicBg from '../assets/collect-bg-picnic.png'
import treasureBg from '../assets/collect-bg-treasure.png'

const STAGE_WIDTH = 480
const STAGE_HEIGHT = 360
const PLAYER_SIZE = 78
const HIGH_SCORE_KEY = 'collect-high-score'
const GEM_SPRITES = [gemRuby, gemAmethyst, gemRose, gemSapphire, gemPearl]

const CHARACTERS = [
  { id: 'fox', name: 'Mango', src: foxSprite },
  { id: 'cat', name: 'Nimbus', src: catSprite },
  { id: 'bunny', name: 'Clover', src: bunnySprite },
  { id: 'frog', name: 'Puddle', src: frogSprite },
  { id: 'penguin', name: 'Pip', src: penguinSprite },
  { id: 'owl', name: 'Hazel', src: owlSprite },
]

const INTRO_LINES = [
  'Hi there!',
  'How are you doing!',
  'One gem will pop up at a time.',
  'Collect it, and it will appear somewhere else!',
  'Do not touch the spiky bomb. That costs points.',
  'I will follow your mouse!',
  'We start now!',
]

const LEVELS = [
  {
    name: 'Gem Garden',
    goal: 25,
    background: gardenBg,
    hint: 'Collect the one gem. It respawns somewhere else. Avoid the bomb.',
    spawns: [
      { kind: 'gem', count: 1, speed: 0, size: 42 },
      { kind: 'bomb', count: 1, speed: 70, size: 50 },
    ],
    cheer: (time) => `Good job! You earned 25 gems in ${formatTime(time)}.`,
  },
  {
    name: 'Snack Grove',
    goal: 35,
    background: groveBg,
    hint: 'One gem, one snack, and a faster bomb. Keep collecting!',
    spawns: [
      { kind: 'gem', count: 1, speed: 0, size: 42 },
      { kind: 'food', count: 1, speed: 78, size: 46 },
      { kind: 'bomb', count: 1, speed: 95, size: 50 },
    ],
    cheer: (time) => `Good job! You earned 35 items in ${formatTime(time)}.`,
  },
  {
    name: 'Night Picnic',
    goal: 60,
    background: picnicBg,
    hint: 'Pizza is on the move. The bomb is faster too.',
    spawns: [
      { kind: 'gem', count: 1, speed: 0, size: 42 },
      { kind: 'food', count: 1, speed: 92, size: 46 },
      { kind: 'pizza', count: 1, speed: 128, size: 50 },
      { kind: 'bomb', count: 1, speed: 120, size: 50 },
    ],
    cheer: (time) => `Good job! You earned 60 items in ${formatTime(time)}.`,
  },
  {
    name: 'Treasure Night',
    goal: null,
    background: treasureBg,
    hint: 'Catch the treasure chest for a bonus. Still avoid the bomb.',
    spawns: [
      { kind: 'gem', count: 1, speed: 0, size: 42 },
      { kind: 'food', count: 1, speed: 100, size: 46 },
      { kind: 'pizza', count: 1, speed: 140, size: 50 },
      { kind: 'treasure', count: 1, speed: 175, size: 58 },
      { kind: 'bomb', count: 1, speed: 145, size: 50 },
    ],
    cheer: () => 'You win! Good job! Keep playing if you want a new high score!',
  },
]

function loadHighScore() {
  try {
    const value = Number(localStorage.getItem(HIGH_SCORE_KEY))
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

function saveHighScore(score) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score))
  } catch {
    // Ignore storage failures in private mode or full quota.
  }
}

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(total / 60)
  const secs = total % 60
  if (minutes === 0) return `${secs}s`
  return `${minutes}:${String(secs).padStart(2, '0')}`
}

function rand(min, max) {
  return min + Math.random() * (max - min)
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function spriteFor(kind) {
  if (kind === 'gem') return pick(GEM_SPRITES)
  if (kind === 'food') return pick([snackSprite, berrySprite, gummySprite])
  if (kind === 'pizza') return pizzaSprite
  if (kind === 'bomb') return bombSprite
  return treasureSprite
}

function randomSpot(player) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const x = rand(-200, 200)
    const y = rand(-130, 130)
    if (!player || Math.hypot(x - player.x, y - player.y) > 70) {
      return { x, y }
    }
  }
  return { x: rand(-200, 200), y: rand(-130, 130) }
}

function makeItem(kind, speed, size, player) {
  const spot = randomSpot(player)
  const target = randomSpot(player)
  return {
    id: `${kind}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    src: spriteFor(kind),
    x: spot.x,
    y: spot.y,
    tx: target.x,
    ty: target.y,
    speed,
    size,
    bob: Math.random() * Math.PI * 2,
  }
}

function spawnLevelItems(level, player) {
  return level.spawns.flatMap((spawn) =>
    Array.from({ length: spawn.count }, () => makeItem(spawn.kind, spawn.speed, spawn.size, player)),
  )
}

function createGame(characterIndex = 0) {
  return {
    phase: 'cover',
    characterIndex,
    introIndex: 0,
    levelIndex: 0,
    score: 0,
    gems: 0,
    food: 0,
    time: 0,
    highScore: loadHighScore(),
    newHighScore: false,
    won: false,
    treasureBonus: 0,
    message: '',
    player: { x: 0, y: -20, facing: 1 },
    hurtUntil: 0,
    pointer: { x: 0, y: -20, active: false },
    items: [],
    pops: [],
  }
}

function toCanvas(x, y, width, height) {
  return [((x + 240) / STAGE_WIDTH) * width, ((180 - y) / STAGE_HEIGHT) * height]
}

function loadImage(src, onLoad) {
  const image = new Image()
  image.src = src
  image.onload = () => onLoad(image)
}

let audioContext = null

function playTone(kind) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    if (!audioContext) audioContext = new AudioContextClass()
    if (audioContext.state === 'suspended') {
      audioContext.resume()
    }
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.type = kind === 'treasure' ? 'triangle' : 'sine'
    oscillator.frequency.value =
      kind === 'bomb' ? 180 : kind === 'food' || kind === 'pizza' ? 420 : kind === 'treasure' ? 660 : 760
    gain.gain.value = 0.05
    oscillator.connect(gain)
    gain.connect(audioContext.destination)
    oscillator.start()
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.16)
    oscillator.stop(audioContext.currentTime + 0.18)
  } catch {
    // Audio is optional.
  }
}

function drawCover(ctx, image, width, height) {
  if (!image) {
    ctx.fillStyle = '#7dd3c7'
    ctx.fillRect(0, 0, width, height)
    return
  }
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
}

function drawSprite(ctx, image, x, y, size) {
  if (!image) return
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size)
}

export default function CollectGame() {
  const canvasRef = useRef(null)
  const boardRef = useRef(null)
  const gameRef = useRef(createGame(0))
  const imagesRef = useRef({ characters: {}, items: {}, backgrounds: {} })
  const [hud, setHud] = useState({
    phase: 'cover',
    characterIndex: 0,
    introIndex: 0,
    levelIndex: 0,
    score: 0,
    gems: 0,
    food: 0,
    time: 0,
    highScore: 0,
    newHighScore: false,
    won: false,
    treasureBonus: 0,
    message: '',
  })

  const syncHud = useCallback(() => {
    const game = gameRef.current
    setHud({
      phase: game.phase,
      characterIndex: game.characterIndex,
      introIndex: game.introIndex,
      levelIndex: game.levelIndex,
      score: game.score,
      gems: game.gems,
      food: game.food,
      time: game.time,
      highScore: game.highScore,
      newHighScore: game.newHighScore,
      won: game.won,
      treasureBonus: game.treasureBonus,
      message: game.message,
    })
  }, [])

  useEffect(() => {
    syncHud()
  }, [syncHud])

  const startRun = useCallback(() => {
    const game = gameRef.current
    const next = createGame(game.characterIndex)
    next.phase = 'intro'
    next.highScore = game.highScore
    gameRef.current = next
    syncHud()
  }, [syncHud])

  const beginCollecting = useCallback(() => {
    const game = gameRef.current
    game.phase = 'playing'
    game.levelIndex = 0
    game.items = spawnLevelItems(LEVELS[0], game.player)
    game.message = ''
    syncHud()
  }, [syncHud])

  const advanceIntro = useCallback(() => {
    const game = gameRef.current
    if (game.phase !== 'intro') return
    if (game.introIndex >= INTRO_LINES.length - 1) {
      beginCollecting()
      return
    }
    game.introIndex += 1
    syncHud()
  }, [beginCollecting, syncHud])

  const continueAfterCheer = useCallback(() => {
    const game = gameRef.current
    if (game.phase !== 'cheer') return
    if (game.levelIndex < LEVELS.length - 1) {
      game.levelIndex += 1
      game.items = spawnLevelItems(LEVELS[game.levelIndex], game.player)
    }
    game.phase = 'playing'
    game.message = ''
    syncHud()
  }, [syncHud])

  const stopPlaying = useCallback(() => {
    const game = gameRef.current
    if (game.phase === 'cover' || game.phase === 'stopped') return
    if (game.score > game.highScore) {
      game.highScore = game.score
      game.newHighScore = true
      saveHighScore(game.score)
    }
    game.phase = 'stopped'
    syncHud()
  }, [syncHud])

  const backToCover = useCallback(() => {
    const highScore = gameRef.current.highScore
    const characterIndex = gameRef.current.characterIndex
    const next = createGame(characterIndex)
    next.highScore = highScore
    gameRef.current = next
    syncHud()
  }, [syncHud])

  const changeCharacter = useCallback(
    (delta) => {
      const game = gameRef.current
      if (game.phase !== 'cover') return
      game.characterIndex = (game.characterIndex + delta + CHARACTERS.length) % CHARACTERS.length
      syncHud()
    },
    [syncHud],
  )

  useEffect(() => {
    CHARACTERS.forEach((character) => {
      loadImage(character.src, (image) => {
        imagesRef.current.characters[character.id] = image
      })
    })
    ;[...GEM_SPRITES, snackSprite, berrySprite, pizzaSprite, gummySprite, treasureSprite, bombSprite].forEach((src) => {
      loadImage(src, (image) => {
        imagesRef.current.items[src] = image
      })
    })
    LEVELS.forEach((level) => {
      loadImage(level.background, (image) => {
        imagesRef.current.backgrounds[level.background] = image
      })
    })
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') changeCharacter(-1)
      if (event.key === 'ArrowRight') changeCharacter(1)
      if (event.key === 'Enter' && gameRef.current.phase === 'cover') startRun()
      if (event.key === ' ' || event.key === 'Enter') {
        if (gameRef.current.phase === 'intro') {
          event.preventDefault()
          advanceIntro()
        } else if (gameRef.current.phase === 'cheer') {
          event.preventDefault()
          continueAfterCheer()
        }
      }
      if (event.key === 'Escape') stopPlaying()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [advanceIntro, changeCharacter, continueAfterCheer, startRun, stopPlaying])

  useEffect(() => {
    const canvas = canvasRef.current
    const board = boardRef.current
    if (!canvas || !board) return undefined

    let frame = 0
    let lastTime = performance.now()
    let running = true
    let hudClock = 0

    const setPointerFromEvent = (event) => {
      const rect = canvas.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * STAGE_WIDTH - 240
      const y = 180 - ((event.clientY - rect.top) / rect.height) * STAGE_HEIGHT
      gameRef.current.pointer = {
        x: Math.max(-220, Math.min(220, x)),
        y: Math.max(-150, Math.min(150, y)),
        active: true,
      }
    }

    const onPointerMove = (event) => {
      if (gameRef.current.phase !== 'playing' && gameRef.current.phase !== 'intro') return
      setPointerFromEvent(event)
    }
    const onPointerDown = (event) => {
      if (gameRef.current.phase === 'intro') {
        advanceIntro()
        return
      }
      if (gameRef.current.phase !== 'playing') return
      canvas.setPointerCapture?.(event.pointerId)
      setPointerFromEvent(event)
    }

    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', onPointerDown)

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
        const level = LEVELS[game.levelIndex] ?? LEVELS[0]
        const phaseBefore = game.phase
        const scoreBefore = game.score

        if (game.phase === 'playing') {
          game.time += elapsed
          hudClock += elapsed

          if (game.pointer.active) {
            const follow = 1 - Math.exp(-9 * elapsed)
            const dx = game.pointer.x - game.player.x
            game.player.x += dx * follow
            game.player.y += (game.pointer.y - game.player.y) * follow
            if (Math.abs(dx) > 1.2) game.player.facing = dx > 0 ? 1 : -1
          }

          for (const item of game.items) {
            item.bob += elapsed * 3
            if (item.speed > 0) {
              const dx = item.tx - item.x
              const dy = item.ty - item.y
              const dist = Math.hypot(dx, dy)
              if (dist < 8) {
                const next = randomSpot(game.player)
                item.tx = next.x
                item.ty = next.y
              } else {
                item.x += (dx / dist) * item.speed * elapsed
                item.y += (dy / dist) * item.speed * elapsed
              }
            }
          }

          const remaining = []
          const spawned = []
          const now = performance.now()
          for (const item of game.items) {
            const hit = Math.hypot(item.x - game.player.x, item.y - game.player.y) < item.size * 0.55 + 28
            if (!hit) {
              remaining.push(item)
              continue
            }

            if (item.kind === 'bomb') {
              if (now < game.hurtUntil) {
                remaining.push(item)
                continue
              }
              playTone('bomb')
              game.score = Math.max(0, game.score - 3)
              game.hurtUntil = now + 900
              game.pops.push({ x: item.x, y: item.y, text: '-3', age: 0, life: 0.8 })
              spawned.push(makeItem('bomb', item.speed, item.size, game.player))
              continue
            }

            playTone(item.kind)
            if (item.kind === 'gem') {
              game.score += 1
              game.gems += 1
              game.pops.push({ x: item.x, y: item.y, text: '+1', age: 0, life: 0.7 })
              spawned.push(makeItem('gem', item.speed, item.size, game.player))
            } else if (item.kind === 'treasure') {
              const bonus = 1 + Math.floor(Math.random() * 10)
              game.score += bonus
              game.treasureBonus = bonus
              game.won = true
              game.pops.push({ x: item.x, y: item.y, text: `+${bonus}`, age: 0, life: 0.9 })
              game.phase = 'cheer'
              game.message = LEVELS[3].cheer()
            } else {
              game.score += 1
              game.food += 1
              game.pops.push({ x: item.x, y: item.y, text: '+1', age: 0, life: 0.7 })
              spawned.push(makeItem(item.kind, item.speed, item.size, game.player))
            }
          }
          game.items = remaining.concat(spawned)

          if (game.score > game.highScore) {
            game.highScore = game.score
            game.newHighScore = true
            saveHighScore(game.score)
          }

          const currentLevel = LEVELS[game.levelIndex]
          if (
            game.phase === 'playing' &&
            currentLevel.goal != null &&
            game.score >= currentLevel.goal
          ) {
            game.phase = 'cheer'
            game.message = currentLevel.cheer(game.time)
          }

          if (hudClock >= 0.1 || game.score !== scoreBefore || game.phase !== phaseBefore) {
            hudClock = 0
            syncHud()
          }
        }

        game.pops = game.pops.filter((pop) => {
          pop.age += elapsed
          pop.y += 28 * elapsed
          return pop.age < pop.life
        })

        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
        ctx.clearRect(0, 0, clientWidth, clientHeight)

        if (game.phase === 'cover') {
          const gradient = ctx.createLinearGradient(0, 0, 0, clientHeight)
          gradient.addColorStop(0, '#7166ff')
          gradient.addColorStop(1, '#66ffeb')
          ctx.fillStyle = gradient
          ctx.fillRect(0, 0, clientWidth, clientHeight)
        } else {
          drawCover(ctx, imagesRef.current.backgrounds[level.background], clientWidth, clientHeight)
        }

        if (game.phase !== 'cover') {
          for (const item of game.items) {
            const bob = Math.sin(item.bob) * 4
            const [x, y] = toCanvas(item.x, item.y + bob, clientWidth, clientHeight)
            drawSprite(ctx, imagesRef.current.items[item.src], x, y, item.size * stageScale)
          }

          const character = CHARACTERS[game.characterIndex]
          const image = imagesRef.current.characters[character.id]
          const [px, py] = toCanvas(game.player.x, game.player.y, clientWidth, clientHeight)
          if (image) {
            const size = PLAYER_SIZE * stageScale
            ctx.save()
            ctx.translate(px, py)
            ctx.scale(game.player.facing, 1)
            ctx.globalAlpha = performance.now() < game.hurtUntil ? 0.45 : 1
            ctx.drawImage(image, -size / 2, -size / 2, size, size)
            ctx.restore()
          }

          ctx.font = `800 ${Math.max(16, 18 * stageScale)}px Nunito, sans-serif`
          ctx.textAlign = 'center'
          for (const pop of game.pops) {
            const [x, y] = toCanvas(pop.x, pop.y, clientWidth, clientHeight)
            ctx.globalAlpha = 1 - pop.age / pop.life
            ctx.fillStyle = '#fff7cc'
            ctx.strokeStyle = '#3b2a12'
            ctx.lineWidth = 4
            ctx.strokeText(pop.text, x, y)
            ctx.fillText(pop.text, x, y)
            ctx.globalAlpha = 1
          }
        }
      } finally {
        if (running) frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => {
      running = false
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', onPointerDown)
    }
  }, [advanceIntro, syncHud])

  const character = CHARACTERS[hud.characterIndex]
  const level = LEVELS[hud.levelIndex] ?? LEVELS[0]
  const showCanvas = hud.phase !== 'cover'

  return (
    <main className="collect-page">
      <section className="collect-hud" aria-label="Collect status">
        <div>
          <h1>Collect!!</h1>
          <p>
            {hud.phase === 'cover'
              ? 'Pick a character, then collect one gem at a time. Avoid the bomb.'
              : hud.phase === 'intro'
                ? 'Tap or press space to skip the hello.'
                : level.hint}
          </p>
        </div>
        <div className="collect-stats">
          <p>
            Score <strong>{hud.score}</strong>
          </p>
          <p>
            Gems <strong>{hud.gems}</strong>
          </p>
          <p>
            Food <strong>{hud.food}</strong>
          </p>
          <p>
            Time <strong>{formatTime(hud.time)}</strong>
          </p>
          <p>
            High score <strong>{hud.highScore}</strong>
          </p>
          {hud.phase !== 'cover' && hud.phase !== 'stopped' && (
            <button type="button" className="collect-stop" onClick={stopPlaying}>
              Stop playing
            </button>
          )}
        </div>
      </section>

      <div className="collect-board" ref={boardRef}>
        <canvas
          className={`collect-canvas${showCanvas ? '' : ' is-cover'}`}
          ref={canvasRef}
        />

        {hud.phase === 'cover' && (
          <div className="collect-cover">
            <p className="collect-cover-kicker">By Incredgirl</p>
            <h2>Collect!!</h2>
            <div className="collect-picker">
              <button
                type="button"
                className="collect-arrow"
                onClick={() => changeCharacter(-1)}
                aria-label="Previous character"
              >
                ←
              </button>
              <div className="collect-hero">
                <img src={character.src} alt="" />
                <p>{character.name}</p>
              </div>
              <button
                type="button"
                className="collect-arrow"
                onClick={() => changeCharacter(1)}
                aria-label="Next character"
              >
                →
              </button>
              <button type="button" className="collect-play" onClick={startRun}>
                PLAY!!
              </button>
            </div>
            <p className="collect-cover-help">Click on the arrows to change costumes</p>
          </div>
        )}

        {hud.phase === 'intro' && (
          <button type="button" className="collect-speech" onClick={advanceIntro}>
            {INTRO_LINES[hud.introIndex]}
          </button>
        )}

        {hud.phase === 'cheer' && (
          <div className="collect-overlay" role="dialog" aria-live="polite">
            <div className="collect-card">
              <p className="collect-card-kicker">{hud.won ? 'Treasure found' : level.name}</p>
              <h2>{hud.won ? 'You win!' : 'Level up!'}</h2>
              <p>{hud.message}</p>
              {hud.treasureBonus > 0 && hud.won && (
                <p>
                  Bonus <strong>+{hud.treasureBonus}</strong>
                </p>
              )}
              <button type="button" className="collect-play" onClick={continueAfterCheer}>
                {hud.won ? 'Keep playing' : 'Continue'}
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'stopped' && (
          <div className="collect-overlay" role="dialog" aria-live="polite">
            <div className="collect-card">
              <p className="collect-card-kicker">Good job!</p>
              <h2>Your score is {hud.score}</h2>
              <p>
                {hud.newHighScore
                  ? 'You have set a new high score! Keep it up.'
                  : `High score: ${hud.highScore}`}
              </p>
              <div className="collect-card-stats">
                <span>
                  Gems <strong>{hud.gems}</strong>
                </span>
                <span>
                  Food <strong>{hud.food}</strong>
                </span>
                <span>
                  Time <strong>{formatTime(hud.time)}</strong>
                </span>
              </div>
              <div className="collect-card-actions">
                <button type="button" className="collect-play" onClick={startRun}>
                  Play again
                </button>
                <button type="button" className="collect-secondary" onClick={backToCover}>
                  Change character
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
