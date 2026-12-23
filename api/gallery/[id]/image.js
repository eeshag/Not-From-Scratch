import { handleGalleryRequest } from '../../../server/galleryApi.js'

export default async function handler(req, res) {
  await handleGalleryRequest(req, res)
}
