import { defineConfig } from 'vite';

// The Python sandbox worker is built on its own, to a fixed path (/exec-worker.js),
// so it gets its own CSP header (wasm + eval allowed ONLY there).
export default defineConfig({
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: false,
    lib: { entry: 'src/exec-worker.ts', formats: ['es'], fileName: () => 'exec-worker.js' },
    rollupOptions: { external: [/^node:/] },
  },
});
