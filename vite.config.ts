import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
    chunkSizeWarningLimit: 1150
  },
  plugins: [{
    name: 'source-entry',
    transformIndexHtml: {order: 'pre', handler(html) {
      return html.replace(/<script defer src="\.\/assets\/index-[\w-]+\.js"><\/script>/,'<script type="module" src="./src/main.ts"></script>')
    }}
  },{
    name: 'offline-entry',
    apply: 'build',
    transformIndexHtml: {order: 'post', handler(html) {
      return html.replace('type="module" crossorigin','defer').replace('rel="stylesheet" crossorigin','rel="stylesheet"')
    }}
  }]
})
