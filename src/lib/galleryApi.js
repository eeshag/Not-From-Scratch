export async function fetchGalleryEntries() {
  const response = await fetch('/api/gallery')
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'The gallery could not be loaded.')
  }

  return Array.isArray(payload.entries) ? payload.entries : []
}

export async function submitGalleryEntry(entry) {
  const response = await fetch('/api/gallery', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(entry),
  })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'This coloring page could not be added.')
  }

  return payload.entry
}
