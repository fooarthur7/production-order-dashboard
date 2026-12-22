import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

const envFile = new URL('../.env', import.meta.url)
const port = process.env.PORT ?? (existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')).PORT : undefined)
const apiPort = Number(port || '3000')
if ((port && !/^\d+$/.test(port)) || apiPort < 1 || apiPort > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535')
}

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': `http://localhost:${apiPort}` } },
  test: { environment: 'jsdom', unstubGlobals: true },
})
