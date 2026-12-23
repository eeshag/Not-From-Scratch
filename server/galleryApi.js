import { addGalleryEntry, getGalleryImage, listGalleryEntries } from './galleryStore.js'

const MAX_BODY_BYTES = 3_500_000

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function readRequestBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body)
  }

  if (typeof req.body === 'string') {
    return Promise.resolve(JSON.parse(req.body || '{}'))
  }

  if (Buffer.isBuffer(req.body)) {
    return Promise.resolve(JSON.parse(req.body.toString('utf8') || '{}'))
  }

  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0

    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('That coloring page is too large to share.'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(Object.assign(new Error('The gallery request was not valid JSON.'), { status: 400 }))
      }
    })

    req.on('error', reject)
  })
}

function getPathname(req) {
  const host = req.headers.host || 'localhost'
  return new URL(req.url || '/', `http://${host}`).pathname
}

export async function handleGalleryRequest(req, res) {
  const pathname = getPathname(req)
  const imageMatch = pathname.match(/^\/api\/gallery\/([^/]+)\/image$/)

  try {
    if (req.method === 'GET' && pathname === '/api/gallery') {
      const entries = await listGalleryEntries()
      sendJson(res, 200, { entries })
      return true
    }

    if (req.method === 'GET' && imageMatch) {
      const image = await getGalleryImage(decodeURIComponent(imageMatch[1]))
      if (!image) {
        sendJson(res, 404, { error: 'That coloring page is not in the gallery.' })
        return true
      }

      res.statusCode = 200
      res.setHeader('Content-Type', image.mime)
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      res.end(image.buffer)
      return true
    }

    if (req.method === 'POST' && pathname === '/api/gallery') {
      const payload = await readRequestBody(req)
      const result = await addGalleryEntry(payload)
      if (result.error) {
        sendJson(res, result.status || 400, { error: result.error })
        return true
      }

      sendJson(res, 201, { entry: result.entry })
      return true
    }

    if (pathname === '/api/gallery' || pathname.startsWith('/api/gallery/')) {
      sendJson(res, 405, { error: 'That gallery action is not supported.' })
      return true
    }

    return false
  } catch (error) {
    sendJson(res, error.status || 500, {
      error: error.message || 'The gallery could not be updated.',
    })
    return true
  }
}

export function galleryApiMiddleware(req, res, next) {
  const pathname = getPathname(req)
  if (pathname !== '/api/gallery' && !pathname.startsWith('/api/gallery/')) {
    next()
    return
  }

  handleGalleryRequest(req, res).then((handled) => {
    if (!handled) {
      next()
    }
  })
}
