import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Warn at 700KB (store has large components, give room)
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor: React core
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          // Vendor: UI libs
          if (id.includes('node_modules/lucide-react') || id.includes('node_modules/clsx') || id.includes('node_modules/tailwind-merge')) {
            return 'vendor-ui';
          }
          // Heavy admin chunk — only loaded when admin panel opens
          if (id.includes('AdminPanel') || id.includes('UserPermissionsModal') || id.includes('UserEditModal') || id.includes('InteractiveColorBox')) {
            return 'chunk-admin';
          }
          // Product views
          if (id.includes('ProductDetailView') || id.includes('ProductQuickView') || id.includes('ProductCard') || id.includes('ProductSectionCarousel')) {
            return 'chunk-products';
          }
          // Modals / overlays
          if (id.includes('CheckoutModal') || id.includes('StoriesModal') || id.includes('CartDrawer') || id.includes('Testimonials')) {
            return 'chunk-modals';
          }
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    hmr: false,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      }
    },
    watch: {
      ignored: ['**/.vs/**', '**/node_modules/**', '**/dist/**', '**/cloudflared.exe', '**/tunnel_url.txt', '**/*.log', '**/server/**']
    }
  }
})
