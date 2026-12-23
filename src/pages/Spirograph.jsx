import './Spirograph.css'
import { useEffect, useRef, useState } from 'react'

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

function downloadSpirograph(sourceCanvas) {
  if (!sourceCanvas || sourceCanvas.width < 1 || sourceCanvas.height < 1) {
    return
  }

  const canvas = document.createElement('canvas')
  canvas.width = sourceCanvas.width
  canvas.height = sourceCanvas.height
  const context = canvas.getContext('2d')
  if (!context) {
    return
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(sourceCanvas, 0, 0)

  const triggerDownload = (url) => {
    const link = document.createElement('a')
    link.href = url
    link.download = 'spirograph.png'
    link.click()
  }

  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (!blob) {
        triggerDownload(canvas.toDataURL('image/png'))
        return
      }

      const url = URL.createObjectURL(blob)
      triggerDownload(url)
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
    return
  }

  triggerDownload(canvas.toDataURL('image/png'))
}

export default function Spirograph() {
  const [sides, setSides] = useState(36)
  const [edges, setEdges] = useState(13)
  const [distance, setDistance] = useState(80)
  const [running, setRunning] = useState(false)
  const canvasRef = useRef(null)
  const boardRef = useRef(null)
  const runningRef = useRef(false)
  const progressRef = useRef(1)
  const paramsRef = useRef({ sides, edges, distance })

  useEffect(() => {
    paramsRef.current = { sides, edges, distance }
    progressRef.current = runningRef.current ? 0 : 1
  }, [sides, edges, distance])

  useEffect(() => {
    const canvas = canvasRef.current
    const board = boardRef.current
    if (!canvas || !board) {
      return undefined
    }

    let frame = 0
    let lastTime = performance.now()

    const draw = (timestamp) => {
      const { clientWidth, clientHeight } = board
      const pixelRatio = window.devicePixelRatio || 1
      const width = Math.max(1, Math.floor(clientWidth * pixelRatio))
      const height = Math.max(1, Math.floor(clientHeight * pixelRatio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }

      const context = canvas.getContext('2d')
      if (!context) {
        frame = requestAnimationFrame(draw)
        return
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, clientWidth, clientHeight)

      const { sides: sideCount, edges: edgeCount, distance: penDistance } = paramsRef.current
      const settings = curveSettings(sideCount, edgeCount, penDistance)
      const reach = Math.abs(settings.fixedTeeth - settings.rollingTeeth) + Math.abs(settings.pen)
      const scale = (Math.min(clientWidth, clientHeight) * 0.4) / Math.max(reach, 0.001)
      const centerX = clientWidth / 2
      const centerY = clientHeight / 2
      const samples = Math.max(480, Math.ceil(settings.turns * 640))
      const visible = Math.max(2, Math.floor(progressRef.current * samples))

      context.lineWidth = 1.7
      context.lineJoin = 'round'
      context.lineCap = 'round'

      let [previousX, previousY] = pointAt(settings, 0, centerX, centerY, scale)
      for (let index = 1; index <= visible; index += 1) {
        const angle = (index / samples) * settings.turns * Math.PI * 2
        const [x, y] = pointAt(settings, angle, centerX, centerY, scale)
        context.strokeStyle = `hsl(${(index / samples) * 320} 72% 42%)`
        context.beginPath()
        context.moveTo(previousX, previousY)
        context.lineTo(x, y)
        context.stroke()
        previousX = x
        previousY = y
      }

      if (runningRef.current && progressRef.current < 1) {
        const elapsed = Math.min(0.05, (timestamp - lastTime) / 1000)
        progressRef.current = Math.min(1, progressRef.current + elapsed / 6)
        if (progressRef.current >= 1) {
          runningRef.current = false
          setRunning(false)
        }
      }
      lastTime = timestamp
      frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  const maxEdges = Math.max(1, sides - 1)

  const changeSides = (value) => {
    const nextSides = Number(value)
    setSides(nextSides)
    setEdges((current) => Math.min(current, Math.max(1, nextSides - 1)))
  }

  const toggleRunning = () => {
    if (runningRef.current) {
      runningRef.current = false
      setRunning(false)
      return
    }
    progressRef.current = 0
    runningRef.current = true
    setRunning(true)
  }

  return (
    <main className="spiro-page">
      <section className="spiro-controls" aria-label="Spirograph controls">
        <h1>Spirograph</h1>

        <label className="spiro-label" htmlFor="sides">
          Sides <span>{sides}</span>
        </label>
        <input
          id="sides"
          type="range"
          min="3"
          max="60"
          step="1"
          value={sides}
          onChange={(event) => changeSides(event.target.value)}
        />

        <label className="spiro-label" htmlFor="edges">
          Edges <span>{Math.min(edges, maxEdges)}</span>
        </label>
        <input
          id="edges"
          type="range"
          min="1"
          max={maxEdges}
          step="1"
          value={Math.min(edges, maxEdges)}
          onChange={(event) => setEdges(Number(event.target.value))}
        />

        <label className="spiro-label" htmlFor="distance">
          Distance <span>{distance}</span>
        </label>
        <input
          id="distance"
          type="range"
          min="10"
          max="160"
          step="1"
          value={distance}
          onChange={(event) => setDistance(Number(event.target.value))}
        />

        <button className="spiro-toggle" type="button" onClick={toggleRunning}>
          {running ? 'Stop' : 'Start'}
        </button>
        <button
          className="spiro-download"
          type="button"
          onClick={() => downloadSpirograph(canvasRef.current)}
        >
          Download
        </button>
      </section>

      <div className="spiro-board" ref={boardRef}>
        <canvas className="spiro-canvas" ref={canvasRef} />
      </div>
    </main>
  )
}
