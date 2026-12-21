// The Python course. Each level: working code -> break it on purpose -> fix it / build something.
import type { RunResult } from './py-core';
import { friendly } from './errors';

export interface Stage {
  goal: string;
  check?: string; // Python expression evaluated after the learner's code, same globals; lands in result.check
  inputs?: string[]; // what the "user" types into input(), in order
  pass: (r: RunResult, code: string) => boolean;
  win: string;
  nudge?: (r: RunResult, code: string) => Nudge;
  nudges?: string[]; // hint texts (Spanish source; translated in locales/)
}
export type Nudge = { i: number; v?: Record<string, string | number> } | null;
const N = (i: number, v?: Record<string, string | number>): Nudge => ({ i, v });

// ---- code words per language (see the JS course for the idea) ----
// tok() translates Spanish words in code, inputs and expected outputs with the
// current language's map. Checks use the same map, so levels stay solvable.
let CODE: Record<string, string> = {};
let CODE_RE: RegExp | null = null;
export function setCodeMap(map: Record<string, string>): void {
  CODE = map;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  CODE_RE = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${keys.join('|')})(?![\\p{L}\\p{N}_])`, 'gu') : null;
}
export const tok = (s: string): string => (CODE_RE ? s.replace(CODE_RE, (m) => CODE[m] ?? m) : s);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plusOne = (c: string) => new RegExp(`${esc(tok('edad'))}\\s*\\+\\s*1`).test(noComments(c));

export interface Level {
  id: string;
  n: number;
  title: string;
  tag: string;
  learn: string[];
  starter: string;
  breakIt: Stage;
  fixIt: Stage;
  final?: boolean;
}

const kind = (r: RunResult) => (r.error ? friendly(r.error).kind : null);
const ok = (r: RunResult) => !r.error;
const outs = (r: RunResult) => r.logs.filter((l) => l.level === 'log').map((l) => l.text.trim());
const has = (r: RunResult, t: string) => outs(r).includes(t);
const last = (r: RunResult) => outs(r).at(-1);
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const noComments = (c: string) => c.replace(/#.*$/gm, '');

export const LEVELS: Level[] = [
  {
    id: 'print',
    n: 1,
    title: 'Habla, máquina',
    tag: 'print',
    learn: [
      '`print()` es tu megáfono: lo que metas dentro sale abajo, en la consola.',
      'Los textos van entre comillas: `"hola"`. Si abres unas comillas, las cierras.',
    ],
    starter: 'print("Hola, mundo")\n',
    breakIt: {
      goal: 'Rómpelo: borra las comillas del final de "Hola, mundo" y dale a Ejecutar.',
      pass: (r) => kind(r) === 'unclosed-string' || kind(r) === 'unclosed-paren',
      win: '¡Primer crash! Así se ve un error de comillas. Ya no te va a asustar.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que la consola diga exactamente: Hola, Kodeboom',
      pass: (r) => ok(r) && has(r, tok('Hola, Kodeboom')),
      win: 'Funciona. Acabas de escribir tu primer programa en Python.',
      nudge: (r) => (ok(r) ? N(0) : null),
      nudges: ['Casi. Tiene que salir justo: Hola, Kodeboom (con la coma y la K mayúscula).'],
    },
  },
  {
    id: 'variables',
    n: 2,
    title: 'Cajas con nombre',
    tag: 'variables',
    learn: [
      'Una variable es una caja con nombre: `vidas = 3`',
      'Puedes cambiarla cuando quieras: `vidas = vidas - 1`',
      'Un f-string mete variables dentro de un texto: `f"Tienes {vidas} vidas"`',
    ],
    starter: 'vidas = 3\nvidas = vidas - 1\nprint(f"Te quedan {vidas} vidas")\n',
    breakIt: {
      goal: 'Rómpelo: en la segunda línea, escribe `Vidas` con V mayúscula a la derecha del igual: `vidas = Vidas - 1`.',
      pass: (r) => kind(r) === 'name-error',
      win: 'Boom. Para Python, vidas y Vidas son dos cosas distintas. Las mayúsculas cuentan.',
    },
    fixIt: {
      goal: 'Arréglalo y quítale todas las vidas: la consola tiene que acabar diciendo "Te quedan 0 vidas".',
      pass: (r) => ok(r) && last(r) === tok('Te quedan 0 vidas'),
      win: 'Game over, pero del bueno. Has cambiado una variable a tu gusto.',
      nudge: () => N(0),
      nudges: ['Pista: resta más vidas, o pon vidas = 0 antes del print.'],
    },
  },
  {
    id: 'tipos',
    n: 3,
    title: '"17" no es 17',
    tag: 'str, int',
    learn: [
      '`"17"` es un texto (str). `17` es un número (int). Parecen iguales, pero no lo son.',
      '`str(17)` convierte un número en texto. `int("17")` convierte un texto en número.',
    ],
    starter: 'edad = 17\nprint("Tienes " + str(edad) + " años")\n',
    breakIt: {
      goal: 'Rómpelo: quita el `str( )` y deja solo `edad` en medio del texto.',
      pass: (r) => kind(r) === 'type-concat',
      win: 'Texto + número = crash. Python no adivina lo que quieres: se lo tienes que decir.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que diga exactamente: El año que viene tendrás 18 años (calculado con `edad + 1`, sin escribir 18 a mano).',
      pass: (r, c) => ok(r) && has(r, tok('El año que viene tendrás 18 años')) && plusOne(c),
      win: 'Perfecto. Sumas como número y lo enseñas como texto. Eso es entender los tipos.',
      nudge: (r, c) => (ok(r) && !plusOne(c) ? N(0) : N(1)),
      nudges: ['Tiene que salir de calcular edad + 1, no de escribir 18.', 'Mira bien el texto: El año que viene tendrás 18 años'],
    },
  },
  {
    id: 'condicionales',
    n: 4,
    title: 'Si pasa esto...',
    tag: 'if / elif / else',
    learn: [
      '`if` decide. Si la condición es verdad, hace lo de dentro.',
      'Lo de dentro va con 4 espacios de sangría. En Python, la sangría manda.',
      '`elif` es "y si no, pero si...". `else` es "en cualquier otro caso".',
    ],
    starter: 'puntos = 120\n\nif puntos >= 100:\n    print("¡Nivel superado!")\nelse:\n    print("Sigue intentando")\n',
    breakIt: {
      goal: 'Rómpelo: borra los espacios del principio de la línea 4, para que `print` quede pegado a la izquierda.',
      pass: (r) => kind(r) === 'indentation',
      win: 'IndentationError: el error más famoso de Python. Ahora ya sabes que los espacios importan.',
    },
    fixIt: {
      goal: 'Arréglalo y añade un `elif` para un récord: si `puntos` es 200 o más, que diga "¡Récord!". Cambia puntos a 250 para probarlo.',
      pass: (r, c) => ok(r) && has(r, tok('¡Récord!')) && /\belif\b/.test(noComments(c)) && !has(r, tok('¡Nivel superado!')),
      win: 'Tres caminos y el programa elige solo. Eso ya es lógica de juego.',
      nudge: (r, c) => {
        if (!/\belif\b/.test(noComments(c))) return N(0);
        if (has(r, tok('¡Nivel superado!'))) return N(1);
        return N(2);
      },
      nudges: ['Usa un elif entre el if y el else.', 'Con 250 puntos sale "¡Nivel superado!". Pon el caso del récord primero: el if mira de arriba a abajo.', 'Pon puntos = 250 y haz que salga justo "¡Récord!".'],
    },
  },
  {
    id: 'bucles',
    n: 5,
    title: 'Otra vez. Y otra.',
    tag: 'while / for',
    learn: [
      '`while` repite mientras la condición sea verdad.',
      '`for i in range(3):` repite 3 veces, con i = 0, 1, 2.',
      'Si la condición nunca se vuelve falsa... bucle infinito. Aquí te lo paramos.',
    ],
    starter: 'n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1\nprint("¡Boom!")\n',
    breakIt: {
      goal: 'Rómpelo: borra la línea `n = n - 1` y ejecuta. Tranquilo, lo paramos a los 3 segundos.',
      pass: (r) => kind(r) === 'timeout',
      win: 'Bucle infinito cazado. n nunca bajaba, así que n > 0 siempre era verdad.',
    },
    fixIt: {
      goal: 'Arréglalo: cuenta atrás desde 10 hasta 1 y luego "¡Boom!".',
      pass: (r) => ok(r) && same(outs(r), ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1', tok('¡Boom!')]),
      win: '10, 9, 8... ¡Boom! Ya controlas los bucles.',
      nudge: () => N(0),
      nudges: ['Tienen que salir 10, 9, 8, 7, 6, 5, 4, 3, 2, 1 y luego ¡Boom!, cada uno en su línea.'],
    },
  },
  {
    id: 'funciones',
    n: 6,
    title: 'Máquinas pequeñas',
    tag: 'def / return',
    learn: [
      'Una función es una máquina: le das datos, hace algo y te devuelve un resultado.',
      '`def saludar(nombre):` crea la máquina. `return` es lo que sale por el otro lado.',
    ],
    starter: 'def saludar(nombre):\n    return "Hola, " + nombre\n\nprint(saludar("Ana"))\n',
    breakIt: {
      goal: 'Rómpelo: llama a la función sin nada dentro: `saludar()`.',
      pass: (r) => kind(r) === 'missing-arg',
      win: 'La máquina pedía un nombre y no le diste nada. Cada parámetro del def hay que pasarlo.',
    },
    fixIt: {
      goal: 'Ahora crea tu máquina: una función `doble(n)` que devuelva el doble de n. Prueba con `print(doble(21))`.',
      check: '[doble(21), doble(0), doble(-4), doble(5)]',
      pass: (r) => ok(r) && same(r.check, [42, 0, -8, 10]),
      win: 'doble(21) = 42. Tu primera función de verdad, y la hemos probado con más números.',
      nudge: (r) => (r.checkError?.startsWith('NameError') ? N(0) : N(1)),
      nudges: ['No encuentro ninguna función llamada doble. Créala con def doble(n):', 'Tiene que devolver (return) n * 2, no solo imprimirlo.'],
    },
  },
  {
    id: 'listas',
    n: 7,
    title: 'La mochila',
    tag: 'listas',
    learn: [
      'Una lista guarda varias cosas en orden: `mochila = ["espada", "poción", "mapa"]`',
      'Se cuentan desde 0: `mochila[0]` es "espada".',
      '`mochila.append("llave")` mete algo al final. `len(mochila)` dice cuántas hay.',
    ],
    starter: 'mochila = ["espada", "poción", "mapa"]\nprint(mochila[0])\n',
    breakIt: {
      goal: 'Rómpelo: pide `mochila[3]`.',
      pass: (r) => kind(r) === 'index-error',
      win: 'Solo hay 3 cosas y van de 0 a 2. La casilla 3 no existe.',
    },
    fixIt: {
      goal: 'Mete una "llave" en la mochila con `append` y haz que se imprima cuántas cosas lleva.',
      check: 'mochila',
      pass: (r, c) => ok(r) && same(r.check, ['espada', 'poción', 'mapa', 'llave'].map(tok)) && has(r, '4') && /\.append\(/.test(noComments(c)),
      win: 'Mochila con 4 cosas. Ya sabes guardar y contar.',
      nudge: (r) => (Array.isArray(r.check) && (r.check as unknown[]).includes(tok('llave')) ? N(0) : N(1)),
      nudges: ['La llave está. Ahora imprime len(mochila).', 'Usa mochila.append("llave").'],
    },
  },
  {
    id: 'diccionarios',
    n: 8,
    title: 'Fichas de personaje',
    tag: 'diccionarios',
    learn: [
      'Un diccionario guarda datos con nombre: `{"nombre": "Kai", "vida": 100}`',
      'Se leen con su llave: `personaje["vida"]`',
      'Se añaden igual: `personaje["fuerza"] = 50`',
    ],
    starter: 'personaje = {"nombre": "Kai", "vida": 100}\nprint(personaje["nombre"])\n',
    breakIt: {
      goal: 'Rómpelo: imprime `personaje["fuerza"]`, que todavía no existe.',
      pass: (r) => kind(r) === 'key-error',
      win: 'KeyError: has pedido una llave que no está. Pasa mucho con datos que vienen de fuera.',
    },
    fixIt: {
      goal: 'Dale al personaje una "fuerza" de 50 y luego imprime su fuerza.',
      check: 'personaje',
      pass: (r) => ok(r) && (r.check as Record<string, unknown>)?.[tok('fuerza')] === 50 && has(r, '50'),
      win: 'Kai ya tiene fuerza 50. Así se guardan las fichas de cualquier juego.',
      nudge: () => N(0),
      nudges: ['Primero personaje["fuerza"] = 50, y después el print.'],
    },
  },
  {
    id: 'input',
    n: 9,
    title: 'Habla conmigo',
    tag: 'input / int',
    learn: [
      '`input("pregunta")` espera a que el usuario escriba algo. Aquí simulamos lo que escribe.',
      'input() siempre devuelve texto. Para hacer cuentas: `int(texto)`.',
    ],
    starter: 'edad = input("¿Cuántos años tienes? ")\nprint(int(edad) + 1)\n',
    breakIt: {
      goal: 'Rómpelo: el usuario escribe "17". Cambia `int(edad)` por `int("diecisiete")`.',
      inputs: ['17'],
      pass: (r) => kind(r) === 'value-int',
      win: 'int() solo entiende cifras. Cuando el texto lo escribe una persona, esto pasa más de lo que crees.',
    },
    fixIt: {
      goal: 'El usuario escribe "8". Haz que se imprima exactamente: El doble es 16 (calculado, no escrito a mano).',
      inputs: ['8'],
      pass: (r, c) => ok(r) && has(r, tok('El doble es 16')) && !/16/.test(noComments(c)),
      win: 'Pregunta, convierte, calcula, responde. Ya hablas con el usuario.',
      nudge: (_r, c) => (/16/.test(noComments(c)) ? N(0) : N(1)),
      nudges: ['No vale escribir 16 a mano: calcúlalo con int(edad) * 2.', 'Tiene que salir justo: El doble es 16'],
    },
  },
  {
    id: 'try',
    n: 10,
    title: 'Red de seguridad',
    tag: 'try / except',
    learn: [
      '`try:` intenta algo. Si peta, salta a `except:` en vez de romperlo todo.',
      'Puedes decir qué error esperas: `except ZeroDivisionError:`',
    ],
    starter: 'pizzas = 8\namigos = 4\nprint(pizzas / amigos)\n',
    breakIt: {
      goal: 'Rómpelo: pon `amigos = 0`.',
      pass: (r) => kind(r) === 'zero-division',
      win: 'Dividir entre cero: el crash clásico. Ahora vamos a ponerle una red.',
    },
    fixIt: {
      goal: 'Con `amigos = 0`, usa try/except para que en vez de petar diga: Sin amigos no hay reparto',
      check: 'amigos',
      pass: (r, c) => ok(r) && r.check === 0 && has(r, tok('Sin amigos no hay reparto')) && /\btry\s*:/.test(noComments(c)),
      win: 'El error pasa, pero tu programa sigue vivo. Eso es código que aguanta golpes.',
      nudge: (r, c) => (!/\btry\s*:/.test(noComments(c)) ? N(0) : r.check !== 0 ? N(1) : N(2)),
      nudges: ['Usa try: y except ZeroDivisionError: con el print dentro.', 'Deja amigos = 0 para probar la red.', 'Tiene que decir justo: Sin amigos no hay reparto'],
    },
  },
  {
    id: 'textos',
    n: 11,
    title: 'Textos con superpoderes',
    tag: 'métodos',
    learn: [
      'Los textos traen herramientas: `"hola".upper()` da "HOLA".',
      'Otras: `.lower()`, `.capitalize()`, `.replace("a", "b")`, `.strip()`.',
    ],
    starter: 'nombre = "kodeboom"\nprint(nombre.upper())\n',
    breakIt: {
      goal: 'Rómpelo: cambia `upper()` por `mayusculas()`.',
      pass: (r) => kind(r) === 'attribute-error',
      win: 'Los métodos se llaman en inglés y tal cual. Si te inventas uno, AttributeError.',
    },
    fixIt: {
      goal: 'Sin cambiar la primera línea, haz que salga "Kodeboom" (solo la primera en mayúscula) y después "kodebum".',
      check: 'nombre',
      pass: (r) => ok(r) && r.check === 'kodeboom' && same(outs(r), ['Kodeboom', 'kodebum']),
      win: 'capitalize y replace dominados. Con esto se limpian datos de verdad.',
      nudge: () => N(0),
      nudges: ['Pista: nombre.capitalize() y nombre.replace("oo", "u").'],
    },
  },
  {
    id: 'recursion',
    n: 12,
    title: 'Espejo infinito',
    tag: 'recursión',
    learn: [
      'Una función puede llamarse a sí misma. Se llama recursión.',
      'Siempre necesita un caso base: un `if` que pare.',
    ],
    starter: 'def cuenta(n):\n    if n == 0:\n        return\n    print(n)\n    cuenta(n - 1)\n\ncuenta(3)\n',
    breakIt: {
      goal: 'Rómpelo: borra las líneas 2 y 3 (el `if n == 0:` y su `return`).',
      pass: (r) => kind(r) === 'recursion',
      win: 'RecursionError: sin caso base, la función se llama sin fin hasta que Python dice basta.',
    },
    fixIt: {
      goal: 'Crea `factorial(n)` recursiva: factorial(5) = 5·4·3·2·1 = 120, y factorial(0) = 1.',
      check: '[factorial(5), factorial(0), factorial(1), factorial(7)]',
      pass: (r, c) => ok(r) && same(r.check, [120, 1, 1, 5040]) && (noComments(c).match(/factorial\(/g) ?? []).length >= 2,
      win: 'Recursión dominada. Esto es lo que pregunta la gente en entrevistas.',
      nudge: (r) => (r.checkError?.startsWith('NameError') ? N(0) : N(1)),
      nudges: ['Crea la función con def factorial(n):', 'Caso base: si n es 0, return 1. Si no, return n * factorial(n - 1).'],
    },
  },
  {
    id: 'bot',
    n: 13,
    title: 'Proyecto final: Bot con memoria',
    tag: 'todo junto',
    final: true,
    learn: [
      'Vas a hacer un bot de texto que recuerda cosas. Usa todo: input, bucles, if, listas y f-strings.',
      'Primero pregunta el nombre. Luego escucha mensajes hasta que el usuario diga "adiós".',
    ],
    starter:
      'nombre = input("¿Cómo te llamas? ")\nprint(f"Encantado, {nombre}")\n\ncosas = []\nwhile True:\n    msg = input("> ")\n    if msg == "adiós":\n        break\n    cosas.append(msg)\n    print(f"Apuntado: {msg}")\n\nprint(f"Hasta luego, {nombre}. Cosas apuntadas: {len(cosas)}")\n',
    breakIt: {
      goal: 'Rómpelo: el usuario escribe "Kai", "me gusta la pizza" y "adiós". Borra el `if` del adiós y su `break`.',
      inputs: ['Kai', 'me gusta la pizza', 'adiós'],
      pass: (r) => kind(r) === 'eof',
      win: 'El bot nunca para de pedir, y el usuario ya no tiene nada más que decir. Toda conversación necesita salida.',
    },
    fixIt: {
      goal: 'Arréglalo y dale memoria: si alguien pregunta "¿cómo me llamo?", responde "Te llamas Kai" (con su nombre) y no lo apuntes. El usuario escribe: Kai, me gusta la pizza, ¿cómo me llamo?, adiós.',
      inputs: ['Kai', 'me gusta la pizza', '¿cómo me llamo?', 'adiós'],
      pass: (r, c) =>
        ok(r) &&
        same(outs(r), ['Encantado, Kai', 'Apuntado: me gusta la pizza', 'Te llamas Kai', 'Hasta luego, Kai. Cosas apuntadas: 1'].map(tok)) &&
        !new RegExp(esc(tok('Te llamas Kai'))).test(noComments(c)),
      win: '¡Tienes un bot con memoria! Eres oficialmente alguien que programa en Python.',
      nudge: (r, c) => {
        if (new RegExp(esc(tok('Te llamas Kai'))).test(noComments(c))) return N(0);
        if (!has(r, tok('Te llamas Kai'))) return N(1);
        return N(2);
      },
      nudges: [
        'No escribas "Kai" a mano: usa la variable nombre, que el bot sirva para cualquiera.',
        'Añade un if msg == "¿cómo me llamo?": que imprima el nombre, y usa continue para no apuntarlo.',
        'Casi. Mira que al final diga "Cosas apuntadas: 1": la pregunta no cuenta como cosa apuntada.',
      ],
    },
  },
];

// ---- translation overlay ----
export interface LevelText {
  title: string;
  tag: string;
  learn: string[];
  breakGoal: string;
  breakWin: string;
  fixGoal: string;
  fixWin: string;
  breakNudges?: string[];
  fixNudges?: string[];
}
export type LevelsPack = Record<string, LevelText>;

export function textOf(l: Level): LevelText {
  return {
    title: l.title, tag: l.tag, learn: l.learn,
    breakGoal: l.breakIt.goal, breakWin: l.breakIt.win, fixGoal: l.fixIt.goal, fixWin: l.fixIt.win,
    ...(l.breakIt.nudges ? { breakNudges: l.breakIt.nudges } : {}),
    ...(l.fixIt.nudges ? { fixNudges: l.fixIt.nudges } : {}),
  };
}

export function localizeLevels(pack: LevelsPack | null, code: Record<string, string>): Level[] {
  setCodeMap(code);
  return LEVELS.map((l) => {
    const t = pack?.[l.id] ?? textOf(l);
    const st = (s: Stage, goal: string, win: string, nudges?: string[]): Stage => ({
      ...s, goal, win, check: s.check && tok(s.check), inputs: s.inputs?.map(tok), nudges: nudges ?? s.nudges,
    });
    return {
      ...l, title: t.title, tag: t.tag, learn: t.learn, starter: tok(l.starter),
      breakIt: st(l.breakIt, t.breakGoal, t.breakWin, t.breakNudges),
      fixIt: st(l.fixIt, t.fixGoal, t.fixWin, t.fixNudges),
    };
  });
}

export function nudgeText(st: Stage, n: Nudge): string | null {
  if (!n) return null;
  const s = st.nudges?.[n.i];
  return s ? s.replace(/\{(\w+)\}/g, (m, k: string) => (n.v && k in n.v ? String(n.v[k]) : m)) : null;
}
