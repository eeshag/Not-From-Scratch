import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { galleryApiMiddleware } from './server/galleryApi.js'

function galleryApiPlugin() {
  return {
    name: 'coloring-gallery-api',
    configureServer(server) {
      server.middlewares.use(galleryApiMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(galleryApiMiddleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), galleryApiPlugin()],
})
