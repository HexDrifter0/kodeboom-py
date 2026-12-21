// Friendly "colega" error engine for Python: maps real Python errors to a friendly line + hint.
// The real error is always shown too (small), so people learn to read it.

export interface RawError {
  name: string;
  message: string;
  line?: number;
}

export interface FriendlyError {
  kind: string;
  title: string;
  hint: string;
  real: string;
  line?: number;
}

type M = RegExpMatchArray | null;
interface Rule {
  kind: string;
  test: (e: RawError) => RegExpMatchArray | boolean | null;
  vars?: (m: M, e: RawError) => Record<string, string>;
}

export interface ErrText {
  title: string;
  hint: string;
  [variant: string]: string;
}
export type ErrPack = Record<string, ErrText>;

// Spanish is the source. Other languages come in through setErrorPack().
export const ES_ERRORS: ErrPack = {
  "timeout": {
    "title": "Boom. Tu código se ha quedado dando vueltas para siempre y he tenido que pararlo.",
    "hint": "Seguramente es un bucle que nunca termina. Mira la condición del while: ¿llega a ser falsa alguna vez?"
  },
  "unclosed-string": {
    "title": "Te has dejado unas comillas abiertas. Un texto empieza con \" y tiene que acabar con \".",
    "hint": "Busca el texto de esa línea y cierra las comillas. Tienen que ser iguales: \" con \" o ' con '."
  },
  "unclosed-paren": {
    "title": "Has abierto un \"{p1}\" y nunca lo cierras. Python se queda esperando como en una cola infinita.",
    "hint": "Cuenta: cada ( necesita su ), cada [ su ] y cada { su }. A veces el fallo está en la línea de antes."
  },
  "assign-in-if": {
    "title": "Has puesto = donde iba ==. Un = guarda, dos == comparan.",
    "hint": "En un if o while, para preguntar \"¿es igual?\" se usa ==."
  },
  "missing-colon": {
    "title": "Te falta los dos puntos \":\" al final de la línea. En Python, if, for, while y def acaban en \":\".",
    "hint": "Mira el final de la línea marcada y añade \":\"."
  },
  "indentation": {
    "title": "Problema de sangría. En Python los espacios del principio no son decoración: dicen qué va dentro de qué.",
    "hint": "Lo que va dentro de un if, for, while o def lleva 4 espacios más que su línea de arriba. Y todo el bloque, igual."
  },
  "syntax": {
    "title": "Python no entiende cómo está escrita esa línea. Es como una frase sin verbo.",
    "hint": "Mira la línea marcada y la de antes: un paréntesis, unos \":\" o una coma de más o de menos."
  },
  "name-error": {
    "title": "Python no conoce a \"{p1}\". Para él es un desconocido.",
    "hint": "O no la has creado antes, o está mal escrita. Ojo con las mayúsculas: vidas y Vidas son distintas. Y los textos van entre comillas."
  },
  "unbound-local": {
    "title": "Dentro de la función usas una variable antes de darle valor ahí dentro.",
    "hint": "Si quieres cambiar una variable de fuera, pásala como parámetro y devuelve el resultado con return."
  },
  "type-concat": {
    "title": "Estás sumando un texto con un número. Para Python es como sumar \"hola\" + 5: no tiene sentido.",
    "hint": "Convierte el número a texto con str(numero), o usa un f-string: f\"Tienes {edad} años\"."
  },
  "missing-arg": {
    "title": "Has llamado a {p1}() sin darle lo que necesita. Le faltan {p2} datos.",
    "hint": "Mira el def: cada nombre entre paréntesis es un dato que tienes que pasar al llamarla."
  },
  "too-many-args": {
    "title": "Le das {p2} datos a una función que solo acepta {p1}.",
    "hint": "Cuenta los parámetros del def y los que pasas al llamarla. Tienen que cuadrar."
  },
  "not-callable": {
    "title": "Estás usando un {p1} como si fuera una función, con paréntesis detrás.",
    "hint": "¿Has llamado a una variable igual que una función (por ejemplo print = 5)? Cámbiale el nombre."
  },
  "not-subscriptable": {
    "title": "Has usado [ ] con un {p1}, y eso no tiene casillas.",
    "hint": "Los [ ] son para listas, textos y diccionarios."
  },
  "index-error": {
    "title": "Has pedido una casilla que no existe. La lista no es tan larga.",
    "hint": "Las listas empiezan en 0: si tiene 3 cosas, van de [0] a [2]. len(lista) te dice cuántas hay."
  },
  "key-error": {
    "title": "Has pedido la llave \"{p1}\" y ese diccionario no la tiene.",
    "hint": "Mira qué llaves tiene (print(dic.keys())) o usa dic.get(\"llave\") para que no pete."
  },
  "zero-division": {
    "title": "Has dividido entre cero. Ni Python ni tu profe de mates saben hacerlo.",
    "hint": "Comprueba antes con un if que el divisor no sea 0, o usa try/except ZeroDivisionError."
  },
  "value-int": {
    "title": "int() no sabe convertir \"{p1}\" en número. Solo entiende cifras.",
    "hint": "int(\"17\") funciona, int(\"diecisiete\") no. Si el texto viene del usuario, protégelo con try/except ValueError."
  },
  "attribute-error": {
    "title": "Un {p1} no sabe hacer \"{p2}\". Ese método no existe.",
    "hint": "Revisa el nombre del método. Para ver lo que sabe hacer: print(dir(valor))."
  },
  "recursion": {
    "title": "Tu función se llama a sí misma sin parar, como dos espejos enfrentados. Se ha quedado sin pila.",
    "hint": "Toda función recursiva necesita un caso base: un if que pare y haga return sin volver a llamarse."
  },
  "eof": {
    "title": "Tu código pide otro input() pero el usuario ya no tiene nada más que escribir.",
    "hint": "Mira la condición que sale del bucle: ¿cuándo deja de pedir datos?"
  },
  "import": {
    "title": "Ese módulo no está aquí. Esta caja de arena solo trae lo básico de Python, sin internet.",
    "hint": "Para estos retos no hace falta importar nada. En tu ordenador sí podrás instalarlo con pip."
  },
  "type-error": {
    "title": "Has mezclado tipos que no casan: como meter un número donde va un texto, o al revés.",
    "hint": "Mira qué tipo tiene cada cosa con print(type(x))."
  },
  "value-error": {
    "title": "El tipo está bien, pero el valor no vale para eso.",
    "hint": "Lee el mensaje real: suele decir qué valor no le ha gustado."
  },
  "thrown": {
    "title": "Tu código ha lanzado su propio error: \"{msg}\".",
    "hint": "Eso lo has hecho tú con raise. Lee el mensaje: dice qué pasa."
  },
  "unknown": {
    "title": "Algo ha petado y ni yo sé muy bien qué. Pasa hasta en las mejores familias.",
    "hint": "Lee el error real de abajo: suele decir la línea. Prueba a quitar lo último que cambiaste."
  }
};

let TEXT: ErrPack = ES_ERRORS;
export function setErrorPack(p: ErrPack): void {
  TEXT = p;
}
const fillT = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (x, k: string) => v[k] ?? x);

const is = (name: string, re?: RegExp) => (e: RawError) => e.name === name && (re ? e.message.match(re) ?? false : true);

export const RULES: Rule[] = [
  {
    kind: 'timeout',
    test: (e) => e.name === 'Timeout',
  },
  {
    kind: 'unclosed-string',
    test: is('SyntaxError', /unterminated (triple-quoted )?string|EOL while scanning|EOF while scanning triple/i),
  },
  {
    kind: 'unclosed-paren',
    test: is('SyntaxError', /'([([{])' was never closed|unexpected EOF/i),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'assign-in-if',
    test: is('SyntaxError', /Maybe you meant '==' or ':='/),
  },
  {
    kind: 'missing-colon',
    test: is('SyntaxError', /expected ':'/),
  },
  {
    kind: 'indentation',
    test: (e) => e.name === 'IndentationError' || e.name === 'TabError',
  },
  {
    kind: 'syntax',
    test: is('SyntaxError'),
  },
  {
    kind: 'name-error',
    test: is('NameError', /name '(\w+)' is not defined/),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'unbound-local',
    test: (e) => e.name === 'UnboundLocalError',
  },
  {
    kind: 'type-concat',
    test: is('TypeError', /can only concatenate str \(not "(\w+)"\) to str|unsupported operand type\(s\) for \+: '(\w+)' and '(\w+)'/),
  },
  {
    kind: 'missing-arg',
    test: is('TypeError', /(\w+)\(\) missing (\d+) required positional argument/),
    vars: (m) => ({ p1: m?.[1] ?? '?', p2: m?.[2] ?? '?' }),
  },
  {
    kind: 'too-many-args',
    test: is('TypeError', /takes (\d+) positional arguments? but (\d+) (?:were|was) given/),
    vars: (m) => ({ p1: m?.[1] ?? '?', p2: m?.[2] ?? '?' }),
  },
  {
    kind: 'not-callable',
    test: is('TypeError', /'(\w+)' object is not callable/),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'not-subscriptable',
    test: is('TypeError', /'(\w+)' object is not subscriptable/),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'index-error',
    test: (e) => e.name === 'IndexError',
  },
  {
    kind: 'key-error',
    test: is('KeyError', /'?([^']*)'?/),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'zero-division',
    test: (e) => e.name === 'ZeroDivisionError',
  },
  {
    kind: 'value-int',
    test: is('ValueError', /invalid literal for int\(\) with base 10: '(.*)'/),
    vars: (m) => ({ p1: m?.[1] ?? '?' }),
  },
  {
    kind: 'attribute-error',
    test: is('AttributeError', /'(\w+)' object has no attribute '(\w+)'/),
    vars: (m) => ({ p1: m?.[1] ?? '?', p2: m?.[2] ?? '?' }),
  },
  {
    kind: 'recursion',
    test: (e) => e.name === 'RecursionError',
  },
  {
    kind: 'eof',
    test: (e) => e.name === 'EOFError',
  },
  {
    kind: 'import',
    test: (e) => e.name === 'ModuleNotFoundError' || e.name === 'ImportError',
  },
  {
    kind: 'type-error',
    test: (e) => e.name === 'TypeError',
  },
  {
    kind: 'value-error',
    test: (e) => e.name === 'ValueError',
  },
  {
    kind: 'thrown',
    test: (e) => e.name === 'Exception',
    vars: (_m, e) => ({ msg: e.message }),
  },
];

export function friendly(e: RawError): FriendlyError {
  const real = e.message ? `${e.name}: ${e.message}` : e.name;
  for (const r of RULES) {
    const res = r.test(e);
    if (res) {
      const mm = typeof res === 'object' ? res : null;
      const v = r.vars?.(mm, e) ?? {};
      const t = TEXT[r.kind] ?? ES_ERRORS[r.kind];
      return { kind: r.kind, title: fillT(t.title, v), hint: fillT(t.hint, v), real, line: e.line };
    }
  }
  return {
    kind: 'unknown',
    title: (TEXT.unknown ?? ES_ERRORS.unknown).title,
    hint: (TEXT.unknown ?? ES_ERRORS.unknown).hint,
    real,
    line: e.line,
  };
}
