import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Token bot tersimpan di browser, jadi hanya skrip dari halaman ini yang boleh berjalan.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  'connect-src http: https:',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

// Port harus sama dengan CORS_ORIGINS di .env bot.
const server = { port: 5173, strictPort: true }

export default defineConfig({
  base: './',
  server,
  preview: server,
  plugins: [
    react(),
    {
      name: 'csp',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
      ],
    },
  ],
})
