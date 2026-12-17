import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') {
    const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.trim()
    const api = url && URL.canParse(url) ? new URL(url) : null
    if (!api || api.protocol !== 'https:' || api.username || api.password || api.search || api.hash ||
        /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(api.hostname)) {
      throw new Error('Set VITE_API_URL to the HTTPS Blueprint gateway URL before release. For local testing run npm run build -- --mode development.')
    }
  }
  return { plugins: [react()] }
})
