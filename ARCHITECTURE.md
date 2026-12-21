# Architecture

## Files

- `src/levels.ts`: the 13 levels. Each has lesson text, a "break" stage (starter code + a check that the learner caused the expected error kind) and a "fix" stage (checks on printed output, plus an optional Python `check` expression run after the learner's code in the same globals).
- `src/py-core.ts`: shared by the worker and the tests. Installs a small Python driver: fresh globals per run, captured stdout, fake `input()` fed from a list, output cap, and the learner's line number from the traceback. `js`, `pyodide_js`, `pyodide.ffi` and `pyodide.http` are blocked so learner code can't reach the JS side.
- `src/exec-worker.ts`: built separately (`vite.worker.config.ts`) to `dist/exec-worker.js`. Loads Pyodide once from `/pyodide/` and runs code on request.
- `src/runner.ts`: keeps one warm worker (Pyodide boot is slow). On timeout it terminates the worker and starts a new one.
- `src/errors.ts`: `friendly()` maps real Python exceptions to a friendly title and hint (texts in packs).
- `src/progress.ts`: localStorage state, export, sanitized import.
- `src/theme.ts`, `src/theme.css`, `public/theme-boot.js`, `src/i18n.ts`: shared with the hub and the other courses (copied).
- `scripts/copy-pyodide.ts`: copies the Pyodide runtime from `node_modules` into `public/pyodide` before each build.

## Security model

| Layer | What it does |
| --- | --- |
| Worker isolation | Learner code runs in WebAssembly inside a Worker: no `window`, no DOM, no cookies, no page storage. JS bridges are blocked in Python. |
| Worker CSP | `script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'`: WebAssembly allowed, no `unsafe-eval`, no outside network. |
| Page CSP | `default-src 'none'`, no `unsafe-*`, `frame-ancestors 'none'`. |
| Rendering | Output is shown with `textContent` only. |
| Timeouts | Each run has a time limit; the worker is terminated and rebooted. |
| Import | Progress JSON is validated and unknown keys dropped. |

`test/headers.test.ts` fails CI if either CSP loosens.

## UI languages (i18n)

The UI speaks es, en, pt (Brazil), fr, de and it. Spanish is the source text.

- `src/i18n.ts` picks the language: `?lang=xx` in the URL, then the saved choice (`localStorage["kodeboom:lang"]`), then the browser language, then English. It is copied as-is into every course site.
- `public/theme-boot.js` sets `<html lang>` before first paint and hides the page for at most 1.5 s while the text is swapped, so there is no flash of Spanish.
- `src/locales/<id>.ts` holds one pack per language. Tests check that every pack has every key and the same `{placeholders}` as Spanish.
- Links between sites carry `?lang=`, so the choice follows the learner from the hub to a course.
- SEO: Spanish is the canonical URL; other languages are `?lang=xx`. `hreflang` alternates (plus `x-default`) are in the HTML, and `applyMeta` sets title, description, `og:locale` and canonical per language.
### Courses

Level text lives in the language packs. Code inside levels (starter code, expected output, checks) is written in Spanish and translated with a per-language code-word map (`tok()`); the same map is applied to the checks, so every level stays solvable. A test runs every level solution through every language. Raw sandbox messages stay in English; the friendly error text comes from the error pack.

## Tests

`bun run test` runs every level against real Pyodide: starter code, the break edit, a correct fix and a wrong/hardcoded fix, in every UI language (through the code-word map). Plus driver tests (blocked bridges, fresh globals, line numbers, output cap) and the headers test.

## Pre-release security review

Backfilled on 2026-12-21 with DeepSeek (a different AI from the one that built it), against 12 points: secrets, headers/CSP, CORS, rate limits, upload limits, deps, debug off, private files, sandbox escape/input validation, XSS, storage/privacy, CI security.

Result: 2 FAIL, fixed.

- #9 sandbox: `sys.modules['js'] = None` can be undone (`del sys.modules['js']; import js`). Accepted as a soft barrier; the real boundary is now the worker: after Pyodide loads, `src/worker-lock.ts` removes fetch/XHR/WebSocket/importScripts/indexedDB/caches/etc. from the worker scope, so reaching `js` gives nothing useful (verified in the browser: all `None`).
- #12 CI: actions pinned to commit SHAs, audit at moderate.
