// Runs learner code in a real Pyodide (same driver as the worker), so tests use real Python errors.
import { loadPyodide } from 'pyodide';
import { installDriver, runCode, type PyLike, type RunResult } from '../src/py-core';
import type { Level } from '../src/levels';

let pyP: Promise<PyLike> | null = null;
export function getPy(): Promise<PyLike> {
  pyP ??= (async () => {
    const py = (await loadPyodide({ stdout: () => {}, stderr: () => {} })) as unknown as PyLike;
    installDriver(py);
    return py;
  })();
  return pyP;
}

export async function runLevel(level: Level, code: string, stage: 'break' | 'fix'): Promise<RunResult> {
  const st = stage === 'break' ? level.breakIt : level.fixIt;
  const py = await getPy();
  return runCode(py, code, { check: st.check, inputs: st.inputs });
}
