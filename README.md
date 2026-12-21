# Kodeboom Python

**Aprende Python rompiéndolo.** 12 niveles + un bot con memoria como proyecto final. Python de verdad en tu navegador. Gratis, sin cuentas.

Live: https://kodeboom-py.pages.dev · Roadmap: https://kodeboom.pages.dev

Every level has two steps:

1. **Rómpelo 💥:** you get working code and a challenge to break it in a specific way. The real Python error is caught and explained "de colega a colega", with the raw traceback line next to it so you learn to read it.
2. **Arréglalo 🔧:** you fix it and hit a goal that is checked automatically (console output, and Python expressions evaluated after your code).

Levels: print, variables, str/int, if/elif/else, while/for, functions, lists, dictionaries, input, try/except, string methods, recursion, and the final project **a bot with memory**.

## How it works

Real CPython (Pyodide 0.27.7, WebAssembly) runs in a Web Worker, self-hosted under `/pyodide/`. Nothing is sent to a server. `input()` is fed from the level's simulated user answers. Infinite loops are stopped by terminating the worker, which then boots again.

## Run it

```bash
bun install
bun run dev
bun run check   # typecheck + tests (real Pyodide) + build
```

## Languages

The site is available in Español, English, Português (BR), Français, Deutsch and Italiano. It picks your browser language and remembers your choice. Add `?lang=en` (or pt, fr, de, it) to any link to force one.

## License

MIT. Part of Kodeboom by HexDrifter.
