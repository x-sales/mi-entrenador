// Carga la app (index.html ya generado) en un DOM mínimo y devuelve su lógica interna.
//
// La app es un único <script> dentro de un bloque { ... }: aquí se extrae, se le
// añade una última línea que expone las funciones que queremos probar y se ejecuta
// en un contexto de Node con un DOM de mentira (sin navegador ni dependencias).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Elemento falso: cualquier propiedad es él mismo (invocable) y cualquier método
// devuelve otro elemento falso. Basta para que la app arranque sin pintar nada.
function elementoFalso() {
  const elemento = new Proxy(function () {}, {
    get(_, prop) {
      if (prop === 'value' || prop === 'textContent' || prop === 'innerHTML' || prop === 'className') return '';
      if (prop === 'hidden') return false;
      if (prop === 'length') return 0;
      if (prop === 'then') return undefined;
      if (prop === Symbol.iterator) return function* () {};
      if (prop === Symbol.toPrimitive) return () => '';
      return elemento;
    },
    set: () => true,
    apply: () => elemento,
  });
  return elemento;
}

const EXPONER = `
globalThis.__app = {
  evalSets, attempts, suggest, roundLoad, loadInfo, setsFor, modOf, inDeload, rirT, applyPlan, rebuildAll,
  P, P0, ALL,
  estado: () => ({ S, SES, cur }),
  fija: (v) => { if ('S' in v) S = v.S; if ('SES' in v) SES = v.SES; if ('cur' in v) cur = v.cur; },
};
`;

export function cargarApp() {
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const abre = html.lastIndexOf('<script>');
  const cierra = html.indexOf('</script>', abre);
  if (abre < 0 || cierra < 0) throw new Error('index.html no tiene el bloque <script> de la app');

  let codigo = html.slice(abre + '<script>'.length, cierra);
  const cuerpo = codigo.trim();
  if (!cuerpo.startsWith('{') || !cuerpo.endsWith('}')) {
    throw new Error('el bloque de la app debe empezar por { y terminar por }');
  }
  const cierreBloque = codigo.lastIndexOf('}');
  codigo = codigo.slice(0, cierreBloque) + EXPONER + codigo.slice(cierreBloque);

  const almacen = new Map();
  const sandbox = {
    document: {
      querySelector: () => elementoFalso(),
      querySelectorAll: () => [],
      getElementById: () => elementoFalso(),
      createElement: () => elementoFalso(),
      addEventListener() {},
      head: elementoFalso(),
      body: elementoFalso(),
      documentElement: elementoFalso(),
    },
    localStorage: {
      getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
      setItem: (k, v) => almacen.set(k, String(v)),
      removeItem: (k) => almacen.delete(k),
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'node' },
    location: { hash: '' },
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    setTimeout: (fn, ms, ...args) => {
      const t = setTimeout(fn, ms, ...args);
      if (t.unref) t.unref();
      return t;
    },
    setInterval: (fn, ms, ...args) => {
      const t = setInterval(fn, ms, ...args);
      if (t.unref) t.unref();
      return t;
    },
    clearTimeout,
    clearInterval,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    console,
  };
  sandbox.window = sandbox;
  const contexto = vm.createContext(sandbox);
  vm.runInContext(codigo, contexto, { filename: 'index.html<script>' });
  return contexto.__app;
}

// Copia a datos planos: los objetos nacen en otro contexto y deepStrictEqual
// compara prototipos, que allí son distintos.
export const plano = (x) => JSON.parse(JSON.stringify(x));
