import { describe, expect, it, beforeAll } from 'vitest';
import { friendly, RULES } from '../src/errors';
import { ES_ERRORS } from '../src/errors';
import { getPy } from './harness';
import { runCode } from '../src/py-core';

beforeAll(async () => {
  await getPy();
}, 60_000);

// Real Python snippets -> the friendly kind they must map to.
const SNIPPETS: [string, string][] = [
  ['print("hola)', 'unclosed-string'],
  ["print('hola)", 'unclosed-string'],
  ['s = """abc', 'unclosed-string'],
  ['print("hola"', 'unclosed-paren'],
  ['x = [1, 2', 'unclosed-paren'],
  ['x = 5\nif x = 5:\n    print(x)', 'assign-in-if'],
  ['if True\n    print(1)', 'missing-colon'],
  ['def f()\n    pass', 'missing-colon'],
  ['if True:\nprint(1)', 'indentation'],
  ['x = 1\n    y = 2', 'indentation'],
  ['def f(:\n    pass', 'syntax'],
  ['print(y)', 'name-error'],
  ['print(hola)', 'name-error'],
  ['x = 0\ndef f():\n    x += 1\nf()', 'unbound-local'],
  ['print("a" + 3)', 'type-concat'],
  ['print(3 + "a")', 'type-concat'],
  ['def f(a):\n    pass\nf()', 'missing-arg'],
  ['def f():\n    pass\nf(1)', 'too-many-args'],
  ['x = 5\nx()', 'not-callable'],
  ['x = 5\nx[0]', 'not-subscriptable'],
  ['[1][3]', 'index-error'],
  ['{}["k"]', 'key-error'],
  ['1 / 0', 'zero-division'],
  ['10 % 0', 'zero-division'],
  ['int("abc")', 'value-int'],
  ['"a".foo()', 'attribute-error'],
  ['def f():\n    f()\nf()', 'recursion'],
  ['input()', 'eof'],
  ['import numpy', 'import'],
  ['import requests', 'import'],
  ['len(5)', 'type-error'],
  ['float("x")', 'value-error'],
  ['raise Exception("mío")', 'thrown'],
];

describe('friendly errors with real Python', () => {
  for (const [code, k] of SNIPPETS) {
    it(`${JSON.stringify(code)} -> ${k}`, async () => {
      const r = runCode(await getPy(), code);
      expect(r.error, 'should error').toBeDefined();
      const f = friendly(r.error!);
      expect(f.kind, `${r.error!.name}: ${r.error!.message}`).toBe(k);
      expect(f.title.length).toBeGreaterThan(10);
      expect(f.real).toContain(r.error!.name);
    });
  }
  it('timeout', () => expect(friendly({ name: 'Timeout', message: '' }).kind).toBe('timeout'));
  it('unknown fallback', () => expect(friendly({ name: 'WeirdError', message: '?' }).kind).toBe('unknown'));
  it('every rule kind is unique', () => expect(new Set(RULES.map((r) => r.kind)).size).toBe(RULES.length));
  it('never insults the learner', () => {
    const all = JSON.stringify(ES_ERRORS);
    expect(all).not.toMatch(/tonto|idiota|inútil|torpe|burro/i);
  });
});
