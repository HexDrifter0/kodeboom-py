// Shared by the worker and the tests: runs learner code inside an already loaded Pyodide.
import type { RawError } from './errors';

export interface LogLine {
  level: 'log' | 'input' | 'error';
  text: string;
}
export interface RunResult {
  logs: LogLine[];
  error?: RawError;
  check?: unknown;
  checkError?: string;
}

export const MAX_LINES = 400;

// Python side. Fresh globals per run, fake input() fed from a list, stdout captured line by line.
// `js` / `pyodide_js` are blocked so learner code can't reach the worker's JS world.
export const DRIVER = String.raw`
import sys, json, builtins
sys.modules['js'] = None
sys.modules['pyodide_js'] = None
sys.modules['pyodide.ffi'] = None
sys.modules['pyodide.http'] = None

class _KbOut:
    def __init__(self, emit, level):
        self.emit, self.level, self.buf, self.n = emit, level, '', 0
    def write(self, s):
        self.buf += str(s)
        while '\n' in self.buf:
            line, self.buf = self.buf.split('\n', 1)
            self._send(line)
        return len(s)
    def _send(self, line):
        self.n += 1
        if self.n <= ${MAX_LINES}:
            self.emit(self.level, line)
        elif self.n == ${MAX_LINES} + 1:
            self.emit('error', '… (too many lines, stopping here)')
    def flush(self):
        if self.buf:
            self._send(self.buf)
            self.buf = ''

def _kb_err(e):
    line = None
    msg = str(e)
    if isinstance(e, SyntaxError):
        msg = e.msg or msg
        if e.filename == '<tu código>':
            line = e.lineno
    else:
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<tu código>':
                line = tb.tb_lineno
            tb = tb.tb_next
    return {'name': type(e).__name__, 'message': msg, 'line': line}

def _kb_run(src, check, inputs, emit):
    q = list(inputs)
    out = _KbOut(emit, 'log')
    def fake_input(prompt=''):
        out.flush()
        if not q:
            raise EOFError('EOF when reading a line')
        v = str(q.pop(0))
        emit('input', str(prompt) + v)
        return v
    g = {'__name__': '__main__'}
    old_out, old_err, old_in = sys.stdout, sys.stderr, builtins.input
    sys.stdout = out
    sys.stderr = _KbOut(emit, 'error')
    builtins.input = fake_input
    res = {}
    try:
        exec(compile(src, '<tu código>', 'exec'), g)
    except BaseException as e:
        res['error'] = _kb_err(e)
    finally:
        out.flush()
        sys.stdout, sys.stderr, builtins.input = old_out, old_err, old_in
    if check and 'error' not in res:
        try:
            res['check'] = eval(compile(check, '<check>', 'eval'), g)
        except BaseException as e:
            res['checkError'] = type(e).__name__ + ': ' + str(e)
    return json.dumps(res, default=repr, ensure_ascii=False)
`;

export interface PyLike {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
}

export function installDriver(py: PyLike): void {
  py.runPython(DRIVER);
}

export function runCode(
  py: PyLike,
  code: string,
  opts: { check?: string; inputs?: string[]; onLog?: (l: LogLine) => void } = {},
): RunResult {
  const res: RunResult = { logs: [] };
  const emit = (level: string, text: string) => {
    const l = { level: level as LogLine['level'], text };
    res.logs.push(l);
    opts.onLog?.(l);
  };
  const fn = py.globals.get('_kb_run') as (s: string, c: string, i: string[], e: typeof emit) => string;
  const out = JSON.parse(fn(code, opts.check ?? '', opts.inputs ?? [], emit)) as Partial<RunResult> & { error?: RawError & { line: number | null } };
  if (out.error) res.error = { name: out.error.name, message: out.error.message, line: out.error.line ?? undefined };
  if ('check' in out) res.check = out.check;
  if (out.checkError) res.checkError = out.checkError;
  return res;
}
