import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
    chunkSizeWarningLimit: 900
  },
  plugins: [{
    name: 'offline-entry',
    apply: 'build',
    transformIndexHtml: {order: 'post', handler(html) {
      return html.replace('type="module" crossorigin','defer').replace('rel="stylesheet" crossorigin','rel="stylesheet"')
    }}
  }]
})
