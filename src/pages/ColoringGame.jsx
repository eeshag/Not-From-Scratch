import './ColoringGame.css'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { COLORING_WORKSHEETS } from '../data/coloringWorksheets.js'
import { submitGalleryEntry } from '../lib/galleryApi.js'

const GALLERY_NAME_KEY = 'coloring-gallery-name'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 8
const ZOOM_STEP = 1.2
const OUTLINE_COLOR = '#18181b'
const OUTLINE_WIDTH = 3.2

const COLOR_OPTIONS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#38bdf8',
  '#3b82f6',
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#d97706',
  '#92400e',
  '#18181b',
  '#ffffff',
]

const compiledWorksheetCache = new Map()
const outlineLayerCanvas = document.createElement('canvas')
const outlinePunchCanvas = document.createElement('canvas')

function getCompiledWorksheet(worksheetId) {
  let compiled = compiledWorksheetCache.get(worksheetId)
  if (!compiled) {
    const worksheet =
      COLORING_WORKSHEETS.find((sheet) => sheet.id === worksheetId) || COLORING_WORKSHEETS[0]
    compiled = compileWorksheet(worksheet)
    compiledWorksheetCache.set(worksheetId, compiled)
  }
  return compiled
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function compileWorksheet(worksheet) {
  return {
    ...worksheet,
    compiledRegions: worksheet.regions.map((region) => ({
      ...region,
      path2d: new Path2D(region.path),
    })),
    compiledDetails: (worksheet.details || []).map((detail) => ({
      ...detail,
      path2d: new Path2D(detail.path),
    })),
  }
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

function drawWorksheetFills(context, compiled, fills) {
  compiled.compiledRegions.forEach((region) => {
    context.fillStyle = fills[region.id] || '#ffffff'
    context.fill(region.path2d)
  })
}

function syncScratchCanvas(canvas, width, height) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
}

function prepareOutlineContext(context, transform) {
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, context.canvas.width, context.canvas.height)
  context.setTransform(transform)
  context.strokeStyle = OUTLINE_COLOR
  context.fillStyle = OUTLINE_COLOR
  context.lineWidth = OUTLINE_WIDTH
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.globalCompositeOperation = 'source-over'
}

function drawWorksheetLines(context, compiled) {
  const { canvas } = context
  if (!canvas) {
    return
  }

  syncScratchCanvas(outlineLayerCanvas, canvas.width, canvas.height)
  syncScratchCanvas(outlinePunchCanvas, canvas.width, canvas.height)

  const layerContext = outlineLayerCanvas.getContext('2d')
  const punchContext = outlinePunchCanvas.getContext('2d')
  if (!layerContext || !punchContext) {
    return
  }

  const transform = context.getTransform()
  const regions = compiled.compiledRegions
  prepareOutlineContext(layerContext, transform)

  regions.forEach((region, index) => {
    const laterRegions = regions.slice(index + 1)
    if (!laterRegions.length) {
      layerContext.stroke(region.path2d)
      return
    }

    // Stroke this region, then punch out every shape drawn above it so
    // earlier outlines cannot show through later coloring sections.
    prepareOutlineContext(punchContext, transform)
    punchContext.stroke(region.path2d)
    punchContext.globalCompositeOperation = 'destination-out'
    punchContext.fillStyle = '#000000'
    laterRegions.forEach((laterRegion) => {
      punchContext.fill(laterRegion.path2d)
    })

    layerContext.save()
    layerContext.setTransform(1, 0, 0, 1, 0, 0)
    layerContext.drawImage(outlinePunchCanvas, 0, 0)
    layerContext.restore()
  })

  layerContext.strokeStyle = OUTLINE_COLOR
  layerContext.fillStyle = OUTLINE_COLOR
  layerContext.lineWidth = OUTLINE_WIDTH
  layerContext.lineCap = 'round'
  layerContext.lineJoin = 'round'
  compiled.compiledDetails.forEach((detail) => {
    if (detail.type === 'fill') {
      layerContext.fill(detail.path2d)
    } else {
      layerContext.stroke(detail.path2d)
    }
  })

  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(outlineLayerCanvas, 0, 0)
  context.restore()
}

function renderColoringCanvas(compiled, fills, strokes) {
  const scale = 2
  const canvas = document.createElement('canvas')
  const strokeLayer = document.createElement('canvas')
  canvas.width = compiled.width * scale
  canvas.height = compiled.height * scale
  strokeLayer.width = canvas.width
  strokeLayer.height = canvas.height

  const context = canvas.getContext('2d')
  const strokeContext = strokeLayer.getContext('2d')
  if (!context || !strokeContext) {
    return null
  }

  strokeContext.setTransform(scale, 0, 0, scale, 0, 0)
  strokes.forEach((stroke) => drawStroke(strokeContext, stroke, 0.5 / scale))

  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, compiled.width, compiled.height)

  drawWorksheetFills(context, compiled, fills)

  context.save()
  context.beginPath()
  context.rect(0, 0, compiled.width, compiled.height)
  context.clip()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.drawImage(strokeLayer, 0, 0)
  context.restore()

  context.setTransform(scale, 0, 0, scale, 0, 0)
  drawWorksheetLines(context, compiled)

  return canvas
}

function downloadColoring(compiled, fills, strokes) {
  const canvas = renderColoringCanvas(compiled, fills, strokes)
  if (!canvas) {
    return
  }

  const triggerDownload = (url) => {
    const link = document.createElement('a')
    link.href = url
    link.download = `${compiled.id}-coloring.png`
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

function exportColoringJpeg(compiled, fills, strokes) {
  const canvas = renderColoringCanvas(compiled, fills, strokes)
  if (!canvas) {
    return ''
  }

  return canvas.toDataURL('image/jpeg', 0.88)
}

function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  const tagName = target.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || target.isContentEditable
}

function WorksheetThumbnail({ worksheet, fills }) {
  const regions = worksheet.regions

  return (
    <svg
      className="worksheet-thumb"
      viewBox={`0 0 ${worksheet.width} ${worksheet.height}`}
      aria-hidden="true"
    >
      <defs>
        {regions.map((region, index) => (
          <mask
            key={`${worksheet.id}-outline-mask-${region.id}`}
            id={`${worksheet.id}-outline-mask-${index}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={worksheet.width}
            height={worksheet.height}
          >
            <rect width={worksheet.width} height={worksheet.height} fill="#ffffff" />
            {regions.slice(index + 1).map((laterRegion) => (
              <path key={laterRegion.id} d={laterRegion.path} fill="#000000" />
            ))}
          </mask>
        ))}
      </defs>
      {regions.map((region) => (
        <path
          key={`${region.id}-fill`}
          d={region.path}
          fill={fills[region.id] || '#ffffff'}
        />
      ))}
      {regions.map((region, index) => (
        <path
          key={`${region.id}-stroke`}
          d={region.path}
          fill="none"
          stroke={OUTLINE_COLOR}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          mask={`url(#${worksheet.id}-outline-mask-${index})`}
        />
      ))}
      {(worksheet.details || []).map((detail, index) => (
        <path
          key={`${worksheet.id}-detail-${index}`}
          d={detail.path}
          fill={detail.type === 'fill' ? OUTLINE_COLOR : 'none'}
          stroke={detail.type === 'fill' ? 'none' : OUTLINE_COLOR}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

export default function ColoringGame() {
  const [selectedWorksheetId, setSelectedWorksheetId] = useState(COLORING_WORKSHEETS[0].id)
  const [showInstructions, setShowInstructions] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [penWidth, setPenWidth] = useState(14)
  const [selectedColor, setSelectedColor] = useState('#ef4444')
  const [activeTool, setActiveTool] = useState('fill')
  const [eraserMode, setEraserMode] = useState('width')
  const [eraserWidth, setEraserWidth] = useState(24)
  const [keyboardPenDown, setKeyboardPenDown] = useState(false)
  const [viewZoom, setViewZoom] = useState(1)
  const [isPanning, setIsPanning] = useState(false)
  const [showGalleryForm, setShowGalleryForm] = useState(false)
  const [galleryName, setGalleryName] = useState(() => localStorage.getItem(GALLERY_NAME_KEY) || '')
  const [galleryNote, setGalleryNote] = useState('')
  const [galleryStatus, setGalleryStatus] = useState('')
  const [galleryError, setGalleryError] = useState('')
  const [isSubmittingGallery, setIsSubmittingGallery] = useState(false)
  const [fillsByWorksheet, setFillsByWorksheet] = useState(() =>
    Object.fromEntries(COLORING_WORKSHEETS.map((sheet) => [sheet.id, {}])),
  )

  const drawingBoardRef = useRef(null)
  const canvasRef = useRef(null)
  const strokesByWorksheetRef = useRef(
    Object.fromEntries(COLORING_WORKSHEETS.map((sheet) => [sheet.id, []])),
  )
  const fillsByWorksheetRef = useRef(fillsByWorksheet)
  const selectedWorksheetIdRef = useRef(selectedWorksheetId)
  const showSidebarRef = useRef(showSidebar)
  const isPointerDownRef = useRef(false)
  const keyboardPenDownRef = useRef(false)
  const penWidthRef = useRef(penWidth)
  const eraserWidthRef = useRef(eraserWidth)
  const selectedColorRef = useRef(selectedColor)
  const activeToolRef = useRef(activeTool)
  const eraserModeRef = useRef(eraserMode)
  const lastPointRef = useRef(null)
  const activeStrokeRef = useRef(null)
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 })
  const redrawRef = useRef(() => {})
  const fitSheetRef = useRef(() => {})
  const spaceDownRef = useRef(false)
  const panStartRef = useRef(null)
  const pointersRef = useRef(new Map())
  const pinchRef = useRef(null)
  const zoomByRef = useRef(() => {})
  const resetViewRef = useRef(() => {})

  const getActiveCompiled = () => getCompiledWorksheet(selectedWorksheetIdRef.current)
  const getActiveStrokes = () => strokesByWorksheetRef.current[selectedWorksheetIdRef.current]
  const getActiveFills = () => fillsByWorksheetRef.current[selectedWorksheetIdRef.current] || {}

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
    showSidebarRef.current = showSidebar
  }, [showSidebar])

  useEffect(() => {
    fillsByWorksheetRef.current = fillsByWorksheet
    redrawRef.current()
  }, [fillsByWorksheet])

  useEffect(() => {
    selectedWorksheetIdRef.current = selectedWorksheetId
    activeStrokeRef.current = null
    lastPointRef.current = null
    fitSheetRef.current()
  }, [selectedWorksheetId])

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
    const outlineLayer = document.createElement('canvas')
    let cachedOutlineKey = ''

    const redrawCanvas = () => {
      const context = canvas.getContext('2d')
      const strokeContext = strokeLayer.getContext('2d')
      if (!context || !strokeContext) {
        return
      }

      const { clientWidth, clientHeight } = drawingBoard
      const compiled = getActiveCompiled()
      const strokes = getActiveStrokes()
      const fills = getActiveFills()

      applyScreenTransform(context)
      context.clearRect(0, 0, clientWidth, clientHeight)
      context.fillStyle = '#f4f4f5'
      context.fillRect(0, 0, clientWidth, clientHeight)

      // Draw paper shadow and white worksheet sheet in world space
      context.save()
      applyWorldTransform(context)
      context.save()
      context.shadowColor = 'rgba(15, 23, 42, 0.14)'
      context.shadowBlur = 24
      context.shadowOffsetY = 8
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, compiled.width, compiled.height)
      context.restore()

      // Clip coloring fills and strokes to the paper sheet
      context.save()
      context.beginPath()
      context.rect(0, 0, compiled.width, compiled.height)
      context.clip()

      drawWorksheetFills(context, compiled, fills)

      // Render freehand pen & width-eraser strokes onto dedicated stroke layer
      applyScreenTransform(strokeContext)
      strokeContext.clearRect(0, 0, clientWidth, clientHeight)
      applyWorldTransform(strokeContext)
      strokes.forEach((stroke) =>
        drawStroke(strokeContext, stroke, 0.5 / cameraRef.current.zoom),
      )

      applyScreenTransform(context)
      context.drawImage(strokeLayer, 0, 0, clientWidth, clientHeight)

      const { x, y, zoom } = cameraRef.current
      const outlineKey = `${compiled.id}:${canvas.width}:${canvas.height}:${x}:${y}:${zoom}`
      if (cachedOutlineKey !== outlineKey) {
        outlineLayer.width = canvas.width
        outlineLayer.height = canvas.height
        const outlineContext = outlineLayer.getContext('2d')
        if (outlineContext) {
          applyScreenTransform(outlineContext)
          outlineContext.clearRect(0, 0, clientWidth, clientHeight)
          applyWorldTransform(outlineContext)
          outlineContext.save()
          outlineContext.beginPath()
          outlineContext.rect(0, 0, compiled.width, compiled.height)
          outlineContext.clip()
          drawWorksheetLines(outlineContext, compiled)
          outlineContext.restore()
        }
        cachedOutlineKey = outlineKey
      }

      // Draw crisp worksheet outlines on top of fills and strokes
      applyScreenTransform(context)
      context.drawImage(outlineLayer, 0, 0, clientWidth, clientHeight)
      context.restore()

      // Crisp sheet border
      context.strokeStyle = '#d4d4d8'
      context.lineWidth = 1.5 / cameraRef.current.zoom
      context.strokeRect(0, 0, compiled.width, compiled.height)
      context.restore()
    }

    const fitWorksheetToBoard = () => {
      const { clientWidth, clientHeight } = drawingBoard
      const compiled = getActiveCompiled()
      if (!clientWidth || !clientHeight || !compiled) {
        return
      }

      const leftInset = showSidebarRef.current && clientWidth > 860 ? 276 : 24
      const rightInset = 24
      const topInset = 28
      const bottomInset = 64
      const availableW = Math.max(200, clientWidth - leftInset - rightInset)
      const availableH = Math.max(200, clientHeight - topInset - bottomInset)

      const zoom = clamp(
        Math.min(availableW / compiled.width, availableH / compiled.height),
        MIN_ZOOM,
        MAX_ZOOM,
      )
      const screenCenterX = leftInset + availableW / 2
      const screenCenterY = topInset + availableH / 2
      cameraRef.current = {
        x: compiled.width / 2 - screenCenterX / zoom,
        y: compiled.height / 2 - screenCenterY / zoom,
        zoom,
      }
      setViewZoom(zoom)
      redrawCanvas()
    }

    let hasInitializedView = false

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

      if (!hasInitializedView) {
        hasInitializedView = true
        fitWorksheetToBoard()
      } else {
        redrawCanvas()
      }
    }

    redrawRef.current = redrawCanvas
    fitSheetRef.current = fitWorksheetToBoard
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
      fitSheetRef.current = () => {}
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (isTypingTarget(event.target)) {
        return
      }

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
      if (isTypingTarget(event.target)) {
        return
      }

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

  const findRegionAtWorldPoint = (point) => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const compiled = getActiveCompiled()
    if (!context || !compiled) {
      return null
    }

    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    for (let index = compiled.compiledRegions.length - 1; index >= 0; index -= 1) {
      const region = compiled.compiledRegions[index]
      if (context.isPointInPath(region.path2d, point.x, point.y)) {
        context.restore()
        return region
      }
    }
    context.restore()
    return null
  }

  const fillRegionAtPoint = (point, color) => {
    const region = findRegionAtWorldPoint(point)
    if (!region) {
      return false
    }

    const sheetId = selectedWorksheetIdRef.current
    const currentFills = fillsByWorksheetRef.current[sheetId] || {}
    const nextSheetFills = { ...currentFills }
    if (color === null) {
      if (!nextSheetFills[region.id]) {
        return false
      }
      delete nextSheetFills[region.id]
    } else {
      nextSheetFills[region.id] = color
    }

    const nextAllFills = {
      ...fillsByWorksheetRef.current,
      [sheetId]: nextSheetFills,
    }
    fillsByWorksheetRef.current = nextAllFills
    setFillsByWorksheet(nextAllFills)
    redrawRef.current()
    return true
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

  const removeStrokeOrFillAtPoint = (point) => {
    const strokes = getActiveStrokes()
    const zoom = cameraRef.current.zoom
    for (let index = strokes.length - 1; index >= 0; index -= 1) {
      const stroke = strokes[index]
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
        strokes.splice(index, 1)
        redrawRef.current()
        return
      }
    }

    fillRegionAtPoint(point, null)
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
    fitSheetRef.current()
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
    const isErasing = activeToolRef.current === 'eraser'
    const stroke = {
      color: isErasing ? '#ffffff' : selectedColorRef.current,
      width: currentStrokeWidth(),
      erase: isErasing,
      points: [point],
    }

    activeStrokeRef.current = stroke
    getActiveStrokes().push(stroke)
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

    if (activeToolRef.current === 'fill') {
      fillRegionAtPoint(point, selectedColorRef.current)
      return
    }

    isPointerDownRef.current = true
    lastPointRef.current = point

    if (activeToolRef.current === 'eraser' && eraserModeRef.current === 'object') {
      removeStrokeOrFillAtPoint(point)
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

    if (activeToolRef.current === 'fill' && !keyboardPenDownRef.current) {
      lastPointRef.current = point
      return
    }

    const shouldDraw = isPointerDownRef.current || keyboardPenDownRef.current
    if (!shouldDraw) {
      lastPointRef.current = point
      return
    }

    if (activeToolRef.current === 'eraser' && eraserModeRef.current === 'object') {
      removeStrokeOrFillAtPoint(point)
      lastPointRef.current = point
      return
    }

    if (!lastPointRef.current || !activeStrokeRef.current) {
      lastPointRef.current = point
      beginStroke(point)
      return
    }

    activeStrokeRef.current.points.push(point)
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

  const handleClearSheet = () => {
    const sheetId = selectedWorksheetIdRef.current
    strokesByWorksheetRef.current[sheetId] = []
    const nextAllFills = {
      ...fillsByWorksheetRef.current,
      [sheetId]: {},
    }
    fillsByWorksheetRef.current = nextAllFills
    setFillsByWorksheet(nextAllFills)
    redrawRef.current()
  }

  const handleDownload = () => {
    downloadColoring(getActiveCompiled(), getActiveFills(), getActiveStrokes())
  }

  const openGalleryForm = () => {
    setGalleryError('')
    setGalleryStatus('')
    setShowGalleryForm(true)
  }

  const closeGalleryForm = () => {
    if (isSubmittingGallery) {
      return
    }
    setShowGalleryForm(false)
  }

  const handleGallerySubmit = async (event) => {
    event.preventDefault()
    const name = galleryName.trim()
    if (!name) {
      setGalleryError('Add a name so people know whose page this is.')
      return
    }

    const compiled = getActiveCompiled()
    const imageDataUrl = exportColoringJpeg(compiled, getActiveFills(), getActiveStrokes())
    if (!imageDataUrl) {
      setGalleryError('This coloring page could not be saved.')
      return
    }

    setIsSubmittingGallery(true)
    setGalleryError('')
    setGalleryStatus('')

    try {
      await submitGalleryEntry({
        name,
        note: galleryNote.trim(),
        worksheetId: compiled.id,
        worksheetName: compiled.name,
        imageDataUrl,
      })
      localStorage.setItem(GALLERY_NAME_KEY, name)
      setGalleryNote('')
      setGalleryStatus('Added to the gallery.')
    } catch (error) {
      setGalleryError(error.message || 'This coloring page could not be added.')
    } finally {
      setIsSubmittingGallery(false)
    }
  }

  const canvasCursor =
    isPanning || activeTool === 'pan'
      ? 'grab'
      : activeTool === 'fill'
        ? 'pointer'
        : 'crosshair'

  return (
    <main className="coloring-game-page">
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setShowSidebar((current) => !current)}
        aria-expanded={showSidebar}
        aria-controls="coloring-tools-sidebar"
      >
        {showSidebar ? 'Hide tools' : 'Show tools'}
      </button>

      <button
        type="button"
        className="info-button"
        onClick={() => setShowInstructions((current) => !current)}
        aria-expanded={showInstructions}
        aria-controls="coloring-game-instructions"
      >
        i
      </button>

      <aside
        id="coloring-tools-sidebar"
        className={`tools-sidebar ${showSidebar ? 'open' : 'closed'}`}
      >
        <h2>Coloring Tools</h2>

        <p className="control-label">Coloring worksheets</p>
        <div className="worksheet-grid" role="group" aria-label="Select a coloring worksheet">
          {COLORING_WORKSHEETS.map((worksheet) => (
            <button
              key={worksheet.id}
              type="button"
              className={`worksheet-option ${selectedWorksheetId === worksheet.id ? 'selected' : ''}`}
              onClick={() => setSelectedWorksheetId(worksheet.id)}
              aria-pressed={selectedWorksheetId === worksheet.id}
            >
              <WorksheetThumbnail
                worksheet={worksheet}
                fills={fillsByWorksheet[worksheet.id] || {}}
              />
              <span className="worksheet-name">{worksheet.name}</span>
            </button>
          ))}
        </div>

        <p className="control-label">Active tool</p>
        <div className="tool-options">
          <button
            type="button"
            className={`tool-button ${activeTool === 'fill' ? 'selected' : ''}`}
            onClick={() => setActiveTool('fill')}
          >
            Fill
          </button>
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

        {(activeTool === 'fill' || activeTool === 'pen') && (
          <>
            {activeTool === 'pen' && (
              <>
                <label className="control-label" htmlFor="coloring-pen-width">
                  Pen width: {penWidth}px
                </label>
                <input
                  id="coloring-pen-width"
                  type="range"
                  min="1"
                  max="40"
                  value={penWidth}
                  onChange={(event) => setPenWidth(Number(event.target.value))}
                />
              </>
            )}

            <p className="control-label">Colors</p>
            <div className="color-options">
              {COLOR_OPTIONS.map((color) => (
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
            <label className="control-label custom-color-label" htmlFor="coloring-custom-color">
              Custom color
            </label>
            <input
              id="coloring-custom-color"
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
                <label className="control-label" htmlFor="coloring-eraser-width">
                  Eraser width: {eraserWidth}px
                </label>
                <input
                  id="coloring-eraser-width"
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

        <div className="sidebar-actions">
          <button type="button" className="clear-button" onClick={handleClearSheet}>
            Clear sheet
          </button>
          <button type="button" className="download-button" onClick={handleDownload}>
            Download coloring
          </button>
          <button type="button" className="gallery-button" onClick={openGalleryForm}>
            Add to gallery
          </button>
          <Link className="gallery-link" to="/gallery">
            Open gallery
          </Link>
        </div>
      </aside>

      {showInstructions && (
        <section id="coloring-game-instructions" className="instructions-panel">
          <h1>How to Play</h1>
          <p>
            Pick any coloring worksheet from the left sidebar. Your progress is saved
            separately for each sheet as you switch between them.
          </p>
          <p>
            Use <strong>Fill</strong> to click any section and fill it with color, or
            switch to <strong>Pen</strong> to color freehand right underneath the black
            outlines.
          </p>
          <p>
            To color with your keyboard, press Down Arrow for pen down and Up Arrow for
            pen up.
          </p>
          <p>
            Scroll to zoom in on details. Hold Space and drag, or use the Move tool, to
            slide around the sheet. Press 0 or Reset to fit the page.
          </p>
          <p>Use Download coloring to save your finished worksheet as a PNG image.</p>
          <p>Use Add to gallery to share this page, with your name, in the coloring gallery.</p>
        </section>
      )}

      <section className="drawing-board-wrap" aria-label="Coloring board">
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
        <div className="board-fabs">
          <button type="button" className="download-fab" onClick={handleDownload}>
            Download coloring
          </button>
          <button type="button" className="gallery-fab" onClick={openGalleryForm}>
            Add to gallery
          </button>
          <Link className="gallery-fab-link" to="/gallery">
            Gallery
          </Link>
        </div>
      )}

      {showGalleryForm && (
        <div className="gallery-modal-backdrop" onClick={closeGalleryForm}>
          <form
            className="gallery-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleGallerySubmit}
          >
            <h2>Add to gallery</h2>
            <p>
              This shares your current worksheet with everyone else. Your name will show
              next to the page.
            </p>
            <label className="control-label" htmlFor="gallery-name">
              Name
            </label>
            <input
              id="gallery-name"
              className="gallery-input"
              type="text"
              maxLength={40}
              value={galleryName}
              onChange={(event) => setGalleryName(event.target.value)}
              autoComplete="nickname"
              required
            />
            <label className="control-label" htmlFor="gallery-note">
              Note <span>(optional)</span>
            </label>
            <textarea
              id="gallery-note"
              className="gallery-textarea"
              maxLength={140}
              rows={3}
              value={galleryNote}
              onChange={(event) => setGalleryNote(event.target.value)}
            />
            {galleryError && <p className="gallery-error">{galleryError}</p>}
            {galleryStatus && (
              <p className="gallery-success">
                {galleryStatus} <Link to="/gallery">See it in the gallery</Link>
              </p>
            )}
            <div className="gallery-modal-actions">
              <button type="button" className="gallery-cancel" onClick={closeGalleryForm}>
                Close
              </button>
              <button type="submit" className="gallery-submit" disabled={isSubmittingGallery}>
                {isSubmittingGallery ? 'Adding...' : 'Share page'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
