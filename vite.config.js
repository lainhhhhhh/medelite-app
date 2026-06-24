import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/cms': {
        target: 'https://data.cms.gov/provider-data/api/1',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/cms/, ''),
      },
    },
  },
})
