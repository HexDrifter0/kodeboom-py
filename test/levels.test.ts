import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { LEVELS, localizeLevels, nudgeText, setCodeMap, textOf, tok } from '../src/levels';
import { friendly, ES_ERRORS, RULES } from '../src/errors';
import { PACKS } from '../src/locales';
import { LOCALES } from '../src/i18n';
import { getPy, runLevel } from './harness';

beforeAll(async () => {
  await getPy();
}, 60_000);

const L = (id: string) => LEVELS.find((l) => l.id === id)!;

// For each level: the learner's "break" edit and a correct "fix".
// Timeout (infinite loop) can't be shown in-process, so that one is checked by kind only.
const CASES: Record<string, { broken: string; fixed: string; wrong?: string }> = {
  print: { broken: 'print("Hola, mundo)\n', fixed: 'print("Hola, Kodeboom")\n', wrong: 'print("hola kodeboom")\n' },
  variables: {
    broken: 'vidas = 3\nvidas = Vidas - 1\nprint(f"Te quedan {vidas} vidas")\n',
    fixed: 'vidas = 3\nvidas = 0\nprint(f"Te quedan {vidas} vidas")\n',
    wrong: 'vidas = 3\nvidas = vidas - 1\nprint(f"Te quedan {vidas} vidas")\n',
  },
  tipos: {
    broken: 'edad = 17\nprint("Tienes " + edad + " años")\n',
    fixed: 'edad = 17\nprint(f"El año que viene tendrás {edad + 1} años")\n',
    wrong: 'edad = 17\nprint("El año que viene tendrás 18 años")\n',
  },
  condicionales: {
    broken: 'puntos = 120\n\nif puntos >= 100:\nprint("¡Nivel superado!")\nelse:\n    print("Sigue intentando")\n',
    fixed: 'puntos = 250\n\nif puntos >= 200:\n    print("¡Récord!")\nelif puntos >= 100:\n    print("¡Nivel superado!")\nelse:\n    print("Sigue intentando")\n',
    wrong: 'puntos = 250\n\nif puntos >= 100:\n    print("¡Nivel superado!")\nelif puntos >= 200:\n    print("¡Récord!")\n',
  },
  bucles: {
    broken: '',
    fixed: 'n = 10\nwhile n > 0:\n    print(n)\n    n = n - 1\nprint("¡Boom!")\n',
    wrong: 'for i in range(10):\n    print(i)\nprint("¡Boom!")\n',
  },
  funciones: {
    broken: 'def saludar(nombre):\n    return "Hola, " + nombre\n\nprint(saludar())\n',
    fixed: 'def doble(n):\n    return n * 2\n\nprint(doble(21))\n',
    wrong: 'def doble(n):\n    print(n * 2)\n\ndoble(21)\n',
  },
  listas: {
    broken: 'mochila = ["espada", "poción", "mapa"]\nprint(mochila[3])\n',
    fixed: 'mochila = ["espada", "poción", "mapa"]\nmochila.append("llave")\nprint(len(mochila))\n',
    wrong: 'mochila = ["espada", "poción", "mapa", "llave"]\nprint(4)\n',
  },
  diccionarios: {
    broken: 'personaje = {"nombre": "Kai", "vida": 100}\nprint(personaje["fuerza"])\n',
    fixed: 'personaje = {"nombre": "Kai", "vida": 100}\npersonaje["fuerza"] = 50\nprint(personaje["fuerza"])\n',
    wrong: 'personaje = {"nombre": "Kai", "vida": 100}\nprint(50)\n',
  },
  input: {
    broken: 'edad = input("¿Cuántos años tienes? ")\nprint(int("diecisiete") + 1)\n',
    fixed: 'edad = input("¿Cuántos años tienes? ")\nprint(f"El doble es {int(edad) * 2}")\n',
    wrong: 'edad = input("¿Cuántos años tienes? ")\nprint("El doble es 16")\n',
  },
  try: {
    broken: 'pizzas = 8\namigos = 0\nprint(pizzas / amigos)\n',
    fixed: 'pizzas = 8\namigos = 0\ntry:\n    print(pizzas / amigos)\nexcept ZeroDivisionError:\n    print("Sin amigos no hay reparto")\n',
    wrong: 'pizzas = 8\namigos = 0\nprint("Sin amigos no hay reparto")\n',
  },
  textos: {
    broken: 'nombre = "kodeboom"\nprint(nombre.mayusculas())\n',
    fixed: 'nombre = "kodeboom"\nprint(nombre.capitalize())\nprint(nombre.replace("oo", "u"))\n',
    wrong: 'nombre = "Kodeboom"\nprint(nombre)\nprint("kodebum")\n',
  },
  recursion: {
    broken: 'def cuenta(n):\n    print(n)\n    cuenta(n - 1)\n\ncuenta(3)\n',
    fixed: 'def factorial(n):\n    if n == 0:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(5))\n',
    wrong: 'def factorial(n):\n    r = 1\n    for i in range(2, n + 1):\n        r *= i\n    return r\n',
  },
  bot: {
    broken:
      'nombre = input("¿Cómo te llamas? ")\nprint(f"Encantado, {nombre}")\n\ncosas = []\nwhile True:\n    msg = input("> ")\n    cosas.append(msg)\n    print(f"Apuntado: {msg}")\n',
    fixed:
      'nombre = input("¿Cómo te llamas? ")\nprint(f"Encantado, {nombre}")\n\ncosas = []\nwhile True:\n    msg = input("> ")\n    if msg == "adiós":\n        break\n    if msg == "¿cómo me llamo?":\n        print(f"Te llamas {nombre}")\n        continue\n    cosas.append(msg)\n    print(f"Apuntado: {msg}")\n\nprint(f"Hasta luego, {nombre}. Cosas apuntadas: {len(cosas)}")\n',
    wrong:
      'nombre = input("¿Cómo te llamas? ")\nprint(f"Encantado, {nombre}")\n\ncosas = []\nwhile True:\n    msg = input("> ")\n    if msg == "adiós":\n        break\n    cosas.append(msg)\n    print(f"Apuntado: {msg}")\n\nprint(f"Hasta luego, {nombre}. Cosas apuntadas: {len(cosas)}")\n',
  },
};

describe('every level', () => {
  it('has a case and unique ids, 13 levels, last is final', () => {
    expect(LEVELS.length).toBe(13);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(13);
    expect(LEVELS.at(-1)!.final).toBe(true);
    LEVELS.forEach((l, i) => expect(l.n).toBe(i + 1));
    for (const l of LEVELS) expect(CASES[l.id], l.id).toBeDefined();
  });

  for (const l of LEVELS) {
    describe(l.id, () => {
      it('starter runs clean and does not already pass the break stage', async () => {
        const r = await runLevel(l, l.starter, 'break');
        expect(r.error, JSON.stringify(r.error)).toBeUndefined();
        expect(l.breakIt.pass(r, l.starter)).toBe(false);
      });
      it('starter does not already pass the fix stage', async () => {
        const r = await runLevel(l, l.starter, 'fix');
        expect(l.fixIt.pass(r, l.starter)).toBe(false);
      });
      if (l.id !== 'bucles') {
        it('the break edit breaks it the expected way', async () => {
          const c = CASES[l.id].broken;
          const r = await runLevel(l, c, 'break');
          expect(r.error, 'should error').toBeDefined();
          expect(l.breakIt.pass(r, c), friendly(r.error!).kind + ' ' + r.error!.message).toBe(true);
          expect(friendly(r.error!).kind).not.toBe('unknown');
        });
      }
      it('a correct fix passes', async () => {
        const c = CASES[l.id].fixed;
        const r = await runLevel(l, c, 'fix');
        expect(r.error, JSON.stringify(r.error)).toBeUndefined();
        expect(l.fixIt.pass(r, c), JSON.stringify(r)).toBe(true);
      });
      if (CASES[l.id].wrong) {
        it('a wrong/hardcoded fix does not pass, and gets a nudge', async () => {
          const c = CASES[l.id].wrong!;
          const r = await runLevel(l, c, 'fix');
          expect(l.fixIt.pass(r, c), JSON.stringify(r)).toBe(false);
          if (!r.error && l.fixIt.nudge) expect(nudgeText(l.fixIt, l.fixIt.nudge(r, c))).toBeTruthy();
        });
      }
    });
  }

  it('bucles break counts a timeout', () => {
    expect(L('bucles').breakIt.pass({ logs: [], error: { name: 'Timeout', message: 'x' } }, '')).toBe(true);
  });
});

describe('driver', () => {
  it('blocks the js bridge', async () => {
    const r = await runLevel(L('print'), 'import js\nprint(js.fetch)\n', 'fix');
    expect(r.error?.name).toMatch(/ModuleNotFoundError|ImportError/);
    expect(friendly(r.error!).kind).toBe('import');
  });
  it('blocks pyodide.ffi / pyodide_js', async () => {
    for (const c of ['import pyodide_js', 'from pyodide.ffi import to_js', 'import pyodide.http']) {
      const r = await runLevel(L('print'), c, 'fix');
      expect(r.error, c).toBeDefined();
    }
  });
  it('fresh globals each run', async () => {
    await runLevel(L('print'), 'secreto = 1', 'fix');
    const r = await runLevel(L('print'), 'print(secreto)', 'fix');
    expect(friendly(r.error!).kind).toBe('name-error');
  });
  it('reports the learner line, not driver lines', async () => {
    const r = await runLevel(L('print'), 'a = 1\nb = 2\nprint(c)\n', 'fix');
    expect(r.error!.line).toBe(3);
    const s = await runLevel(L('print'), 'x = 1\nprint("hola)\n', 'fix');
    expect(s.error!.line).toBe(2);
  });
  it('error inside a function reports the deepest learner line', async () => {
    const r = await runLevel(L('print'), 'def f():\n    return 1 / 0\n\nf()\n', 'fix');
    expect(r.error!.line).toBe(2);
  });
  it('input echoes prompt + answer, and stdout order is kept', async () => {
    const r = await runLevel(L('input'), 'print("a")\nx = input("¿? ")\nprint("b", x)\n', 'fix');
    expect(r.logs.map((l) => `${l.level}:${l.text}`)).toEqual(['log:a', 'input:¿? 8', 'log:b 8']);
  });
  it('caps huge output', async () => {
    const r = await runLevel(L('print'), 'for i in range(5000):\n    print(i)\n', 'fix');
    expect(r.logs.length).toBeLessThanOrEqual(402);
    expect(r.logs.at(-1)!.level).toBe('error');
  });
  it('print without newline still shows', async () => {
    const r = await runLevel(L('print'), 'print("hola", end="")', 'fix');
    expect(r.logs[0].text).toBe('hola');
  });
  it('restores print/input after a run', async () => {
    await runLevel(L('bot'), 'raise Exception("boom")', 'fix');
    const r = await runLevel(L('print'), 'print("ok")', 'fix');
    expect(r.logs.map((l) => l.text)).toEqual(['ok']);
  });
  it('check errors are separate from code errors', async () => {
    const r = await runLevel(L('funciones'), 'print(1)', 'fix');
    expect(r.error).toBeUndefined();
    expect(r.checkError).toMatch(/^NameError/);
  });
});

// Every UI language: same keys as Spanish, same {placeholders}, and every level still
// solvable once its code words are translated (solutions go through the same map).
const ph = (x: string) => (x.match(/\{(?:p\d|msg|n|lang)\}/g) ?? []).sort().join();
for (const { id } of LOCALES) {
  describe(`locale ${id}`, () => {
    const pk = PACKS[id];
    it('has every UI key with the same placeholders', () => {
      const es = PACKS.es.ui as Record<string, unknown>;
      const ui = pk.ui as Record<string, unknown>;
      for (const [k, v] of Object.entries(es)) {
        expect(ui[k], `${id}.ui.${k}`).toBeTruthy();
        if (typeof v === 'string') expect(ph(ui[k] as string), `${id}.ui.${k}`).toBe(ph(v));
      }
    });
    it('has every error text with the same placeholders', () => {
      for (const kind of [...RULES.map((r) => r.kind), 'unknown']) {
        for (const [k, v] of Object.entries(ES_ERRORS[kind])) {
          expect(pk.errors[kind]?.[k], `${id}.errors.${kind}.${k}`).toBeTruthy();
          expect(ph(pk.errors[kind][k]), `${id}.errors.${kind}.${k}`).toBe(ph(v));
        }
      }
    });
    it('has text for every level, nudges included', () => {
      if (!pk.levels) return;
      for (const l of LEVELS) {
        const es = textOf(l);
        const t = pk.levels[l.id];
        expect(t, `${id} ${l.id}`).toBeTruthy();
        expect(t.learn.length, `${id} ${l.id} learn`).toBe(es.learn.length);
        for (const k of ['breakNudges', 'fixNudges'] as const) {
          expect(t[k]?.length ?? 0, `${id} ${l.id} ${k}`).toBe(es[k]?.length ?? 0);
          es[k]?.forEach((n, i) => expect(ph(t[k]![i]), `${id} ${l.id} ${k}[${i}]`).toBe(ph(n)));
        }
        for (const k of ['title', 'tag', 'breakGoal', 'breakWin', 'fixGoal', 'fixWin'] as const) expect(t[k], `${id} ${l.id} ${k}`).toBeTruthy();
      }
    });
    if (id === 'es') return;
    for (const l0 of LEVELS) {
      it(`${l0.id}: starter runs, solutions pass in ${id}`, async () => {
        const l = localizeLevels(pk.levels, pk.code).find((x) => x.id === l0.id)!;
        const r0 = await runLevel(l, l.starter, 'break');
        expect(r0.error, `${id} ${l.id} starter ${JSON.stringify(r0.error)}`).toBeUndefined();
        expect(l.breakIt.pass(r0, l.starter)).toBe(false);
        const { broken, fixed, wrong } = CASES[l.id];
        if (broken) {
          const r = await runLevel(l, tok(broken), 'break');
          expect(l.breakIt.pass(r, tok(broken)), `${id} ${l.id} brk ${JSON.stringify(r)}`).toBe(true);
        }
        const rf = await runLevel(l, tok(fixed), 'fix');
        expect(l.fixIt.pass(rf, tok(fixed)), `${id} ${l.id} fix ${JSON.stringify(rf)}`).toBe(true);
        if (wrong) {
          const rw = await runLevel(l, tok(wrong), 'fix');
          expect(l.fixIt.pass(rw, tok(wrong)), `${id} ${l.id} wrong`).toBe(false);
        }
      }, 20_000);
    }
    afterAll(() => setCodeMap({}));
  });
}
