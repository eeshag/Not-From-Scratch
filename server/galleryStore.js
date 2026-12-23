import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const MAX_ENTRIES = 200
const MAX_IMAGE_BYTES = 2_500_000
const NAME_MAX = 40
const NOTE_MAX = 140
const WORKSHEET_NAME_MAX = 40

function getDataDir() {
  if (process.env.GALLERY_DATA_DIR) {
    return process.env.GALLERY_DATA_DIR
  }

  if (process.env.VERCEL) {
    return path.join('/tmp', 'nfs-coloring-gallery')
  }

  return path.join(process.cwd(), 'data', 'gallery')
}

function getIndexPath() {
  return path.join(getDataDir(), 'index.json')
}

function getImagePath(id, extension) {
  return path.join(getDataDir(), `${id}.${extension}`)
}

async function ensureStore() {
  await mkdir(getDataDir(), { recursive: true })
}

async function readIndex() {
  await ensureStore()

  try {
    const raw = await readFile(getIndexPath(), 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return []
    }
    throw error
  }
}

async function writeIndex(entries) {
  await ensureStore()
  await writeFile(getIndexPath(), JSON.stringify(entries, null, 2))
}

function cleanText(value, maxLength) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

function parseImageDataUrl(imageDataUrl) {
  const match = String(imageDataUrl || '').match(
    /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/,
  )

  if (!match) {
    return null
  }

  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1]
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64')

  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
    return null
  }

  const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'
  return { mime, buffer, extension }
}

export async function listGalleryEntries() {
  const entries = await readIndex()
  return entries
    .slice()
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      note: entry.note,
      worksheetId: entry.worksheetId,
      worksheetName: entry.worksheetName,
      createdAt: entry.createdAt,
      imageUrl: `/api/gallery/${entry.id}/image`,
    }))
}

export async function addGalleryEntry(payload) {
  const name = cleanText(payload?.name, NAME_MAX)
  const note = cleanText(payload?.note, NOTE_MAX)
  const worksheetId = cleanText(payload?.worksheetId, 60)
  const worksheetName = cleanText(payload?.worksheetName, WORKSHEET_NAME_MAX)
  const image = parseImageDataUrl(payload?.imageDataUrl)

  if (!name) {
    return { error: 'Please add a name for the gallery.', status: 400 }
  }

  if (!worksheetId || !worksheetName) {
    return { error: 'This coloring page is missing worksheet info.', status: 400 }
  }

  if (!image) {
    return { error: 'That coloring page image could not be saved.', status: 400 }
  }

  const entries = await readIndex()
  const entry = {
    id: randomUUID(),
    name,
    note,
    worksheetId,
    worksheetName,
    createdAt: new Date().toISOString(),
    mime: image.mime,
    extension: image.extension,
  }

  await ensureStore()
  await writeFile(getImagePath(entry.id, entry.extension), image.buffer)

  const nextEntries = [entry, ...entries].slice(0, MAX_ENTRIES)
  await writeIndex(nextEntries)

  return {
    entry: {
      id: entry.id,
      name: entry.name,
      note: entry.note,
      worksheetId: entry.worksheetId,
      worksheetName: entry.worksheetName,
      createdAt: entry.createdAt,
      imageUrl: `/api/gallery/${entry.id}/image`,
    },
  }
}

export async function getGalleryImage(id) {
  const safeId = String(id || '')
  if (!/^[0-9a-f-]{36}$/i.test(safeId)) {
    return null
  }

  const entries = await readIndex()
  const entry = entries.find((item) => item.id === safeId)
  if (!entry) {
    return null
  }

  try {
    const buffer = await readFile(getImagePath(entry.id, entry.extension || 'jpg'))
    return {
      buffer,
      mime: entry.mime || 'image/jpeg',
    }
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}
