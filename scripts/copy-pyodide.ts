// Copies the Pyodide runtime from node_modules into public/pyodide (served from our own origin).
import { copyFileSync, mkdirSync } from 'node:fs';
const FILES = ['pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
mkdirSync('public/pyodide', { recursive: true });
for (const f of FILES) copyFileSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`);
console.log('pyodide copied');
