import './DrawingGame.css'
import { useEffect, useRef, useState } from 'react'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 8
const ZOOM_STEP = 1.2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function drawStroke(context, stroke, minDotRadius) {
  if (!stroke.points.length) {
    return
  }

  context.save()
  context.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over'
  context.strokeStyle = stroke.color
  context.fillStyle = stroke.color
  context.lineWidth = stroke.width
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  context.arc(
    stroke.points[0].x,
    stroke.points[0].y,
    Math.max(stroke.width / 2, minDotRadius),
    0,
    Math.PI * 2,
  )
  context.fill()

  for (let index = 1; index < stroke.points.length; index += 1) {
    context.beginPath()
    context.moveTo(stroke.points[index - 1].x, stroke.points[index - 1].y)
    context.lineTo(stroke.points[index].x, stroke.points[index].y)
    context.stroke()
  }
  context.restore()
}

function getInkBounds(strokes) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  strokes.forEach((stroke) => {
    if (stroke.erase || !stroke.points.length) {
      return
    }

    const radius = stroke.width / 2
    stroke.points.forEach((point) => {
      minX = Math.min(minX, point.x - radius)
      minY = Math.min(minY, point.y - radius)
      maxX = Math.max(maxX, point.x + radius)
      maxY = Math.max(maxY, point.y + radius)
    })
  })

  if (!Number.isFinite(minX)) {
    return null
  }

  return { minX, minY, maxX, maxY }
}

function downloadDrawing(strokes) {
  const padding = 32
  const maxSize = 4096
  const bounds = getInkBounds(strokes)
  const contentWidth = bounds ? Math.max(bounds.maxX - bounds.minX, 1) : 800
  const contentHeight = bounds ? Math.max(bounds.maxY - bounds.minY, 1) : 600
  const exportWidth = contentWidth + padding * 2
  const exportHeight = contentHeight + padding * 2
  const scale = Math.min(2, maxSize / exportWidth, maxSize / exportHeight)
  const canvas = document.createElement('canvas')
  const strokeLayer = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(exportWidth * scale))
  canvas.height = Math.max(1, Math.ceil(exportHeight * scale))
  strokeLayer.width = canvas.width
  strokeLayer.height = canvas.height

  const context = canvas.getContext('2d')
  const strokeContext = strokeLayer.getContext('2d')
  if (!context || !strokeContext) {
    return
  }

  const originX = bounds ? bounds.minX - padding : 0
  const originY = bounds ? bounds.minY - padding : 0
  strokeContext.setTransform(scale, 0, 0, scale, -originX * scale, -originY * scale)
  strokes.forEach((stroke) => drawStroke(strokeContext, stroke, 0.5 / scale))

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(strokeLayer, 0, 0)

  const triggerDownload = (url) => {
    const link = document.createElement('a')
    link.href = url
    link.download = 'drawing.png'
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

export default function DrawingGame() {
  const [showInstructions, setShowInstructions] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [penWidth, setPenWidth] = useState(8)
  const [selectedColor, setSelectedColor] = useState('#18181b')
  const [activeTool, setActiveTool] = useState('pen')
  const [eraserMode, setEraserMode] = useState('width')
  const [eraserWidth, setEraserWidth] = useState(20)
  const [keyboardPenDown, setKeyboardPenDown] = useState(false)
  const [viewZoom, setViewZoom] = useState(1)
  const [isPanning, setIsPanning] = useState(false)
  const drawingBoardRef = useRef(null)
  const canvasRef = useRef(null)
  const isPointerDownRef = useRef(false)
  const keyboardPenDownRef = useRef(false)
  const penWidthRef = useRef(penWidth)
  const eraserWidthRef = useRef(eraserWidth)
  const selectedColorRef = useRef(selectedColor)
  const activeToolRef = useRef(activeTool)
  const eraserModeRef = useRef(eraserMode)
  const lastPointRef = useRef(null)
  const strokesRef = useRef([])
  const activeStrokeRef = useRef(null)
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 })
  const redrawRef = useRef(() => {})
  const spaceDownRef = useRef(false)
  const panStartRef = useRef(null)
  const pointersRef = useRef(new Map())
  const pinchRef = useRef(null)
  const zoomByRef = useRef(() => {})
  const resetViewRef = useRef(() => {})
  const colorOptions = [
    '#18181b',
    '#ef4444',
    '#f97316',
    '#f59e0b',
    '#eab308',
    '#84cc16',
    '#22c55e',
    '#14b8a6',
    '#06b6d4',
    '#3b82f6',
    '#6366f1',
    '#a855f7',
    '#ec4899',
    '#f43f5e',
    '#a8a29e',
    '#ffffff',
  ]

  useEffect(() => {
    penWidthRef.current = penWidth
  }, [penWidth])

  useEffect(() => {
    eraserWidthRef.current = eraserWidth
  }, [eraserWidth])

  useEffect(() => {
    selectedColorRef.current = selectedColor
  }, [selectedColor])

  useEffect(() => {
    keyboardPenDownRef.current = keyboardPenDown
  }, [keyboardPenDown])

  useEffect(() => {
    activeToolRef.current = activeTool
  }, [activeTool])

  useEffect(() => {
    eraserModeRef.current = eraserMode
  }, [eraserMode])

  useEffect(() => {
    const canvas = canvasRef.current
    const drawingBoard = drawingBoardRef.current

    if (!canvas || !drawingBoard) {
      return undefined
    }

    const applyScreenTransform = (context) => {
      const dpr = window.devicePixelRatio || 1
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.lineCap = 'round'
      context.lineJoin = 'round'
    }

    const applyWorldTransform = (context) => {
      const { x, y, zoom } = cameraRef.current
      applyScreenTransform(context)
      context.translate(-x * zoom, -y * zoom)
      context.scale(zoom, zoom)
    }

    const strokeLayer = document.createElement('canvas')

    const redrawCanvas = () => {
      const context = canvas.getContext('2d')
      const strokeContext = strokeLayer.getContext('2d')
      if (!context || !strokeContext) {
        return
      }

      const { clientWidth, clientHeight } = drawingBoard
      applyScreenTransform(context)
      context.clearRect(0, 0, clientWidth, clientHeight)
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, clientWidth, clientHeight)

      applyScreenTransform(strokeContext)
      strokeContext.clearRect(0, 0, clientWidth, clientHeight)
      applyWorldTransform(strokeContext)
      strokesRef.current.forEach((stroke) =>
        drawStroke(strokeContext, stroke, 0.5 / cameraRef.current.zoom),
      )

      applyScreenTransform(context)
      context.drawImage(strokeLayer, 0, 0, clientWidth, clientHeight)
    }

    const resizeCanvas = () => {
      const { clientWidth, clientHeight } = drawingBoard

      if (!clientWidth || !clientHeight) {
        return
      }

      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.floor(clientWidth * dpr)
      canvas.height = Math.floor(clientHeight * dpr)
      canvas.style.width = `${clientWidth}px`
      canvas.style.height = `${clientHeight}px`
      strokeLayer.width = canvas.width
      strokeLayer.height = canvas.height
      redrawCanvas()
    }

    redrawRef.current = redrawCanvas
    resizeCanvas()
    const observer = new ResizeObserver(resizeCanvas)
    observer.observe(drawingBoard)
    window.addEventListener('resize', resizeCanvas)

    const handleWheel = (event) => {
      event.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const screenX = event.clientX - rect.left
      const screenY = event.clientY - rect.top
      const camera = cameraRef.current

      const shouldPanWithWheel =
        !event.ctrlKey && !event.metaKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)
      if (shouldPanWithWheel) {
        camera.x += event.deltaX / camera.zoom
        camera.y += event.deltaY / camera.zoom
      } else {
        const factor = Math.exp(-event.deltaY * 0.0018)
        const nextZoom = clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM)
        const worldX = camera.x + screenX / camera.zoom
        const worldY = camera.y + screenY / camera.zoom
        camera.zoom = nextZoom
        camera.x = worldX - screenX / nextZoom
        camera.y = worldY - screenY / nextZoom
        setViewZoom(nextZoom)
      }

      redrawCanvas()
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resizeCanvas)
      canvas.removeEventListener('wheel', handleWheel)
      redrawRef.current = () => {}
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setKeyboardPenDown(true)
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setKeyboardPenDown(false)
        lastPointRef.current = null
      }

      if (event.code === 'Space') {
        event.preventDefault()
        spaceDownRef.current = true
        setIsPanning(true)
      }

      if (event.key === '=' || event.key === '+') {
        event.preventDefault()
        zoomByRef.current(ZOOM_STEP)
      }

      if (event.key === '-' || event.key === '_') {
        event.preventDefault()
        zoomByRef.current(1 / ZOOM_STEP)
      }

      if (event.key === '0') {
        event.preventDefault()
        resetViewRef.current()
      }
    }

    const handleKeyUp = (event) => {
      if (event.code === 'Space') {
        spaceDownRef.current = false
        if (!panStartRef.current) {
          setIsPanning(false)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const getScreenPoint = (event) => {
    const canvas = canvasRef.current
    if (!canvas) {
      return null
    }

    const rect = canvas.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  const screenToWorld = (screenPoint) => {
    const camera = cameraRef.current
    return {
      x: camera.x + screenPoint.x / camera.zoom,
      y: camera.y + screenPoint.y / camera.zoom,
    }
  }

  const getWorldPoint = (event) => {
    const screenPoint = getScreenPoint(event)
    return screenPoint ? screenToWorld(screenPoint) : null
  }

  const currentStrokeWidth = () => {
    const screenWidth =
      activeToolRef.current === 'eraser' ? eraserWidthRef.current : penWidthRef.current
    return screenWidth / cameraRef.current.zoom
  }

  const pointToSegmentDistance = (point, from, to) => {
    const dx = to.x - from.x
    const dy = to.y - from.y
    if (dx === 0 && dy === 0) {
      return Math.hypot(point.x - from.x, point.y - from.y)
    }

    const t = Math.max(
      0,
      Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy)),
    )
    const nearestX = from.x + t * dx
    const nearestY = from.y + t * dy
    return Math.hypot(point.x - nearestX, point.y - nearestY)
  }

  const removeStrokeAtPoint = (point) => {
    const zoom = cameraRef.current.zoom
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const stroke = strokesRef.current[index]
      const threshold = Math.max(8 / zoom, stroke.width / 2 + 4 / zoom)
      const points = stroke.points

      if (stroke.erase || !points.length) {
        continue
      }

      const hit =
        points.length === 1
          ? Math.hypot(point.x - points[0].x, point.y - points[0].y) <= threshold
          : points.some((currentPoint, pointIndex) => {
              if (pointIndex === 0) {
                return false
              }
              return (
                pointToSegmentDistance(point, points[pointIndex - 1], currentPoint) <= threshold
              )
            })

      if (hit) {
        strokesRef.current.splice(index, 1)
        redrawRef.current()
        return
      }
    }
  }

  const zoomAtScreenPoint = (screenX, screenY, nextZoom) => {
    const camera = cameraRef.current
    const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)
    const worldX = camera.x + screenX / camera.zoom
    const worldY = camera.y + screenY / camera.zoom
    camera.zoom = zoom
    camera.x = worldX - screenX / zoom
    camera.y = worldY - screenY / zoom
    setViewZoom(zoom)
    redrawRef.current()
  }

  const zoomBy = (factor) => {
    const drawingBoard = drawingBoardRef.current
    if (!drawingBoard) {
      return
    }

    zoomAtScreenPoint(
      drawingBoard.clientWidth / 2,
      drawingBoard.clientHeight / 2,
      cameraRef.current.zoom * factor,
    )
  }

  const resetView = () => {
    cameraRef.current = { x: 0, y: 0, zoom: 1 }
    setViewZoom(1)
    redrawRef.current()
  }

  useEffect(() => {
    zoomByRef.current = zoomBy
    resetViewRef.current = resetView
  })

  const shouldPan = (event) =>
    activeToolRef.current === 'pan' || spaceDownRef.current || event.button === 1

  const startPan = (event) => {
    const screenPoint = getScreenPoint(event)
    if (!screenPoint) {
      return
    }

    panStartRef.current = {
      screenX: screenPoint.x,
      screenY: screenPoint.y,
      cameraX: cameraRef.current.x,
      cameraY: cameraRef.current.y,
    }
    setIsPanning(true)
    isPointerDownRef.current = false
    activeStrokeRef.current = null
    lastPointRef.current = null
  }

  const updatePan = (event) => {
    const panStart = panStartRef.current
    const screenPoint = getScreenPoint(event)
    if (!panStart || !screenPoint) {
      return
    }

    const zoom = cameraRef.current.zoom
    cameraRef.current.x = panStart.cameraX - (screenPoint.x - panStart.screenX) / zoom
    cameraRef.current.y = panStart.cameraY - (screenPoint.y - panStart.screenY) / zoom
    redrawRef.current()
  }

  const stopPan = () => {
    panStartRef.current = null
    if (!spaceDownRef.current) {
      setIsPanning(false)
    }
  }

  const beginStroke = (point) => {
    const stroke = {
      color: activeToolRef.current === 'eraser' ? '#ffffff' : selectedColorRef.current,
      width: currentStrokeWidth(),
      erase: activeToolRef.current === 'eraser',
      points: [point],
    }

    activeStrokeRef.current = stroke
    strokesRef.current.push(stroke)
    redrawRef.current()
  }

  const handlePointerDown = (event) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Some environments cannot capture synthetic or already-released pointers.
    }
    pointersRef.current.set(event.pointerId, getScreenPoint(event))

    if (pointersRef.current.size === 2) {
      const points = [...pointersRef.current.values()]
      const [first, second] = points
      if (first && second) {
        pinchRef.current = {
          distance: Math.hypot(second.x - first.x, second.y - first.y),
          zoom: cameraRef.current.zoom,
          centerX: (first.x + second.x) / 2,
          centerY: (first.y + second.y) / 2,
          cameraX: cameraRef.current.x,
          cameraY: cameraRef.current.y,
        }
      }
      isPointerDownRef.current = false
      activeStrokeRef.current = null
      lastPointRef.current = null
      stopPan()
      return
    }

    if (shouldPan(event) || event.button === 1) {
      event.preventDefault()
      startPan(event)
      return
    }

    if (event.button !== 0) {
      return
    }

    const point = getWorldPoint(event)
    if (!point) {
      return
    }

    isPointerDownRef.current = true
    lastPointRef.current = point

    if (activeToolRef.current === 'eraser' && eraserModeRef.current === 'object') {
      removeStrokeAtPoint(point)
      return
    }

    beginStroke(point)
  }

  const handlePointerMove = (event) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, getScreenPoint(event))
    }

    if (pinchRef.current && pointersRef.current.size >= 2) {
      const points = [...pointersRef.current.values()]
      const [first, second] = points
      if (!first || !second) {
        return
      }

      const pinch = pinchRef.current
      const distance = Math.hypot(second.x - first.x, second.y - first.y)
      const centerX = (first.x + second.x) / 2
      const centerY = (first.y + second.y) / 2
      const nextZoom = clamp(
        pinch.zoom * (distance / Math.max(pinch.distance, 1)),
        MIN_ZOOM,
        MAX_ZOOM,
      )
      const worldX = pinch.cameraX + pinch.centerX / pinch.zoom
      const worldY = pinch.cameraY + pinch.centerY / pinch.zoom
      cameraRef.current.zoom = nextZoom
      cameraRef.current.x = worldX - centerX / nextZoom
      cameraRef.current.y = worldY - centerY / nextZoom
      setViewZoom(nextZoom)
      redrawRef.current()
      return
    }

    if (panStartRef.current) {
      updatePan(event)
      return
    }

    const point = getWorldPoint(event)
    if (!point) {
      return
    }

    const shouldDraw = isPointerDownRef.current || keyboardPenDownRef.current
    if (!shouldDraw) {
      lastPointRef.current = point
      return
    }

    if (activeToolRef.current === 'eraser' && eraserModeRef.current === 'object') {
      removeStrokeAtPoint(point)
      lastPointRef.current = point
      return
    }

    if (!lastPointRef.current) {
      lastPointRef.current = point
      beginStroke(point)
      return
    }

    const stroke = activeStrokeRef.current
    if (stroke) {
      stroke.points.push(point)
    }

    lastPointRef.current = point
    redrawRef.current()
  }

  const handlePointerUp = (event) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) {
      pinchRef.current = null
    }

    if (panStartRef.current) {
      stopPan()
    }

    isPointerDownRef.current = false
    activeStrokeRef.current = null
    if (!keyboardPenDownRef.current) {
      lastPointRef.current = null
    }
  }

  const canvasCursor = isPanning || activeTool === 'pan' ? 'grab' : 'crosshair'

  return (
    <main className="drawing-game-page">
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setShowSidebar((current) => !current)}
        aria-expanded={showSidebar}
        aria-controls="drawing-tools-sidebar"
      >
        {showSidebar ? 'Hide tools' : 'Show tools'}
      </button>

      <button
        type="button"
        className="info-button"
        onClick={() => setShowInstructions((current) => !current)}
        aria-expanded={showInstructions}
        aria-controls="drawing-game-instructions"
      >
        i
      </button>

      <aside
        id="drawing-tools-sidebar"
        className={`tools-sidebar ${showSidebar ? 'open' : 'closed'}`}
      >
        <h2>Tools</h2>
        <p className="control-label">Active tool</p>
        <div className="tool-options tool-options-three">
          <button
            type="button"
            className={`tool-button ${activeTool === 'pen' ? 'selected' : ''}`}
            onClick={() => setActiveTool('pen')}
          >
            Pen
          </button>
          <button
            type="button"
            className={`tool-button ${activeTool === 'eraser' ? 'selected' : ''}`}
            onClick={() => setActiveTool('eraser')}
          >
            Eraser
          </button>
          <button
            type="button"
            className={`tool-button ${activeTool === 'pan' ? 'selected' : ''}`}
            onClick={() => setActiveTool('pan')}
          >
            Move
          </button>
        </div>

        {activeTool === 'pen' && (
          <>
            <label className="control-label" htmlFor="pen-width">
              Pen width: {penWidth}px
            </label>
            <input
              id="pen-width"
              type="range"
              min="1"
              max="40"
              value={penWidth}
              onChange={(event) => setPenWidth(Number(event.target.value))}
            />

            <p className="control-label">Colors</p>
            <div className="color-options">
              {colorOptions.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-swatch ${selectedColor === color ? 'selected' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => setSelectedColor(color)}
                  aria-label={`Select ${color} color`}
                />
              ))}
            </div>
            <label className="control-label custom-color-label" htmlFor="custom-color">
              Custom color
            </label>
            <input
              id="custom-color"
              className="custom-color-input"
              type="color"
              value={selectedColor}
              onChange={(event) => setSelectedColor(event.target.value)}
              aria-label="Pick a custom color"
            />
          </>
        )}

        {activeTool === 'eraser' && (
          <>
            <p className="control-label eraser-mode-label">Eraser mode</p>
            <div className="tool-options">
              <button
                type="button"
                className={`tool-button ${eraserMode === 'width' ? 'selected' : ''}`}
                onClick={() => setEraserMode('width')}
              >
                Width eraser
              </button>
              <button
                type="button"
                className={`tool-button ${eraserMode === 'object' ? 'selected' : ''}`}
                onClick={() => setEraserMode('object')}
              >
                Remove object
              </button>
            </div>

            {eraserMode === 'width' && (
              <>
                <label className="control-label" htmlFor="eraser-width">
                  Eraser width: {eraserWidth}px
                </label>
                <input
                  id="eraser-width"
                  type="range"
                  min="4"
                  max="70"
                  value={eraserWidth}
                  onChange={(event) => setEraserWidth(Number(event.target.value))}
                />
              </>
            )}
          </>
        )}

        {activeTool === 'pan' && (
          <p className="pan-help">Drag the board to move around. Scroll to zoom in or out.</p>
        )}

        <p className="pen-state">
          Keyboard pen: <strong>{keyboardPenDown ? 'Down' : 'Up'}</strong>
        </p>
        <button
          type="button"
          className="download-button"
          onClick={() => downloadDrawing(strokesRef.current)}
        >
          Download drawing
        </button>
      </aside>

      {showInstructions && (
        <section id="drawing-game-instructions" className="instructions-panel">
          <h1>How to Play</h1>
          <p>
            To draw with your mouse, press and hold the mouse button, then release it
            when you want to stop drawing.
          </p>
          <p>
            To draw with your keyboard, use the Down Arrow for pen down and the Up
            Arrow for pen up.
          </p>
          <p>
            Scroll to zoom in and out. Hold Space and drag, or use the Move tool, to
            slide around the infinite board.
          </p>
          <p>Use the left sidebar to adjust pen width, colors, and other features.</p>
          <p>Use Download drawing to save the whole board as a PNG image.</p>
        </section>
      )}

      <section className="drawing-board-wrap" aria-label="Drawing board">
        <div className="drawing-board" ref={drawingBoardRef}>
          <canvas
            ref={canvasRef}
            className="drawing-canvas"
            style={{ cursor: canvasCursor }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onContextMenu={(event) => event.preventDefault()}
          />
        </div>
      </section>

      <div className="zoom-controls" aria-label="Board zoom">
        <button type="button" onClick={() => zoomBy(1 / ZOOM_STEP)} aria-label="Zoom out">
          −
        </button>
        <span>{Math.round(viewZoom * 100)}%</span>
        <button type="button" onClick={() => zoomBy(ZOOM_STEP)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="zoom-reset" onClick={resetView}>
          Reset
        </button>
      </div>

      {!showSidebar && (
        <button
          type="button"
          className="download-fab"
          onClick={() => downloadDrawing(strokesRef.current)}
        >
          Download drawing
        </button>
      )}
    </main>
  )
}
