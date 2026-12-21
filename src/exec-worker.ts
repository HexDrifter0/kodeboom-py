// Python sandbox worker. Loads Pyodide once (self-hosted under /pyodide/), then runs code on request.
// The page kills this worker on timeout and starts a fresh one.
import { loadPyodide } from 'pyodide';
import { installDriver, runCode, type PyLike } from './py-core';
import { lockWorkerGlobals } from './worker-lock';

const post = (m: unknown) => (self as unknown as Worker).postMessage(m);

const ready = (async () => {
  const py = (await loadPyodide({ indexURL: '/pyodide/', stdout: () => {}, stderr: () => {} })) as unknown as PyLike;
  installDriver(py);
  lockWorkerGlobals(); // Pyodide is loaded; nothing below needs network or storage
  return py;
})();

ready.then(
  () => post({ type: 'ready' }),
  (e: unknown) => post({ type: 'boot-error', message: String((e as Error)?.message ?? e) }),
);

self.onmessage = async (ev: MessageEvent) => {
  const m = ev.data as { type: string; code: string; check?: string; inputs?: string[] };
  if (m.type !== 'run') return;
  const py = await ready;
  post({ type: 'start' });
  try {
    const r = runCode(py, String(m.code).slice(0, 20000), {
      check: m.check,
      inputs: (m.inputs ?? []).map(String),
      onLog: (l) => post({ type: 'log', ...l }),
    });
    post({ type: 'done', error: r.error, check: r.check, checkError: r.checkError });
  } catch (e) {
    post({ type: 'done', error: { name: 'Error', message: String((e as Error)?.message ?? e).split('\n').slice(-2).join(' ') } });
  }
};
