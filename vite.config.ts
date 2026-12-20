import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import gzipAssets from './scripts/gzip-assets.mjs'
import { version } from './package.json'

const API_URL = "http://101.33.237.28:8083/"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), gzipAssets],
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  server: {
    open: false, // 项目启动时自动打开浏览器
    proxy: {
      '/api': {
        target: API_URL,
        changeOrigin: true,
      },
      '/steam': {
        target: API_URL,
        changeOrigin: true,
      },
      '/hello': {
        target: API_URL,
        changeOrigin: true,
      },
    },
  },
})
