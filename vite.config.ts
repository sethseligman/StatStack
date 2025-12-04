import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react({
    jsxRuntime: 'automatic',
    jsxImportSource: 'react'
  })],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks - separate large libraries
          'vendor-react': ['react', 'react-dom'],
          'vendor-ui': ['framer-motion', '@heroicons/react'],
          'vendor-utils': ['date-fns', 'zustand'],
          
          // Game-specific chunks
          'game-core': [
            './src/core/engine/CoreGameEngine.ts',
            './src/core/engine/GameEngine.ts',
            './src/core/engine/QBGameEngine.ts'
          ],
          'game-components': [
            './src/components/Game.tsx',
            './src/components/GameOver.tsx',
            './src/components/GameIntroModal.tsx'
          ]
        }
      }
    },
    // Increase chunk size warning limit slightly
    chunkSizeWarningLimit: 600,
    // Enable source maps for debugging
    sourcemap: false,
    // Optimize dependencies
    commonjsOptions: {
      include: [/node_modules/]
    }
  },
  // Optimize dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'zustand',
      'framer-motion',
      '@heroicons/react'
    ]
  }
}) 