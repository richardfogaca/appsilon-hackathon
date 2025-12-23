import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { resolve } from 'path';

/**
 * Vite config for building standalone bundle for R package.
 *
 * This builds a single IIFE bundle that includes:
 * - React + ReactDOM
 * - All widget components
 * - Bridge integration
 * - Tailwind CSS
 *
 * Usage: pnpm build:standalone
 */
export default defineConfig({
  plugins: [react()],
  // Define process.env for browser compatibility
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env': JSON.stringify({}),
  },
  css: {
    postcss: {
      plugins: [tailwindcss(), autoprefixer()],
    },
  },
  build: {
    outDir: 'dist-standalone',
    emptyDirBeforeWrite: true,
    lib: {
      entry: resolve(__dirname, 'src/standalone.tsx'),
      name: 'ShinyAIAssistant',
      formats: ['iife'],
      fileName: () => 'shiny-ai-assistant.js',
    },
    rollupOptions: {
      output: {
        // Inline all dynamic imports
        inlineDynamicImports: true,
        // Name CSS file consistently
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'shiny-ai-assistant.css';
          }
          return assetInfo.name || 'asset';
        },
      },
    },
    // Minify for production (use esbuild, it's built-in)
    minify: 'esbuild',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
