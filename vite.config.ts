import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Dirección pública para las vistas previas al compartir (og:image). Cambiala en .env con VITE_SITE_URL.
process.env.VITE_SITE_URL ??= 'https://gym.lucianodelapena.com'

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build:
    mode === 'single'
      ? { outDir: 'dist-single' }
      : // invite.html es la página de los links /r/<nombre> (vista previa propia al compartir)
        { rollupOptions: { input: { main: resolve(__dirname, 'index.html'), invite: resolve(__dirname, 'invite.html') } } },
  server: { allowedHosts: true },
}))
