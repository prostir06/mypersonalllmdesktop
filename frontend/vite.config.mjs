import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === 'analyze' &&
      visualizer({
        open: false,
        filename: 'build/stats.html',
        gzipSize: true,
        brotliSize: true,
      }),
  ].filter(Boolean),
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'build',
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'router',
              test: /node_modules[\\/]react-router/,
              priority: 25,
            },
            {
              name: 'query',
              test: /node_modules[\\/]@tanstack[\\/]react-query/,
              priority: 25,
            },
            {
              name: 'vendor-helpers',
              test: /node_modules[\\/]@babel[\\/]runtime[\\/]/,
              priority: 25,
            },
            {
              name: 'katex',
              test: /node_modules[\\/](katex|remark-math|rehype-katex)[\\/]/,
              priority: 25,
            },
            {
              name: 'syntax-highlighter',
              test: /node_modules[\\/](react-syntax-highlighter|refractor|prismjs)[\\/]/,
              priority: 20,
            },
            {
              name: 'markdown',
              test: /node_modules[\\/](react-markdown|remark-gfm|micromark|mdast|unist|hast)/,
              priority: 20,
            },
            {
              name: 'bootstrap-ui',
              test: /node_modules[\\/](bootstrap|react-bootstrap)[\\/]/,
              priority: 15,
            },
            {
              name: 'axios',
              test: /node_modules[\\/]axios[\\/]/,
              priority: 15,
            },
            {
              name: 'toastify',
              test: /node_modules[\\/]react-toastify[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx,js,jsx}'],
    coverage: {
      all: false,
      provider: 'v8',
      include: [
        'src/components/**',
        'src/hooks/**',
        'src/services/**',
        'src/pages/**',
        'src/context/**',
        'src/utils/**',
        'src/i18n/**',
      ],
      thresholds: {
        lines: 60,
        statements: 60,
      },
    },
  },
}));
