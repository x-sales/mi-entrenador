// Tests de la mejora 1 (dato verdad): RIR explícito, peso real por serie,
// attempts robusto, validación de alimentos y escape de nombres.
// Ejecutar:  node --test tests/
// Extraen el código real de src/app.html (foodError..suggest) y lo prueban
// con stubs mínimos; no ejecutan el resto de la app ni tocan la red.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.html'), 'utf8');
const start = src.indexOf('function foodError');
const end = src.indexOf('\nfunction stp');
assert.ok(start > 0 && end > start, 'bloque testeable no encontrado en src/app.html');
const code = src.slice(start, end);
const escLine = src.split('\n').find(l => l.startsWith('const esc='));
assert.ok(escLine, 'esc no encontrado');

// Estado mutable que los stubs leen en cada caso.
const state = { SES: {}, cur: { date: '2026-12-31', mod: null }, hist: [], last: null };
const sandbox = {
  console,
  S: { settings: { w: {}, goal: 'recomp' } },
  get SES() { return state.SES; },
  get cur() { return state.cur; },
  pd: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
  fmt: n => String(Math.round(n * 10) / 10).replace('.', ','),
  rirT: e => (e.rest >= 90 ? 2 : 1),
  baseHist: () => state.hist,
  lastAny: () => state.last,
  roundLoad: (e, w) => Math.max(0, Math.round(w * 2) / 2),
  loadInfo: () => null,
  noW: e => e.u === 'peso corporal' || e.u === 'seg',
  modOf: () => state.cur.mod,
};
vm.createContext(sandbox);
vm.runInContext(code + '\n;globalThis.__api={foodError,evalSets,attempts,suggest,repWeight};', sandbox);
vm.runInContext(escLine + '\n;globalThis.__esc=esc;', sandbox);
const { foodError, evalSets, attempts, suggest } = sandbox.__api;
const esc = sandbox.__esc;

const E = { id: 'pa1', n: 'Press de banca', sets: 4, rMin: 8, rMax: 12, w: 20, u: 'kg/mancuerna', inc: 2, rest: 120 };
const serie = (w, r, rir) => ({ w, r, done: true, rir, rirExplicit: true });
const serieSinRir = (w, r) => ({ w, r, done: true });
const sesion = sets => ({ ex: { pa1: sets } });
function prepara(sesiones) { // sesiones: [[fecha, sets], ...] de más reciente a más antigua
  state.SES = {}; state.hist = sesiones.map(([d]) => d); state.last = sesiones[0][0];
  state.cur = { date: '2026-12-31', mod: null };
  for (const [d, sets] of sesiones) state.SES[d] = sesion(sets);
}
const top = (w, rir) => [serie(w, 12, rir), serie(w, 12, rir), serie(w, 12, rir), serie(w, 12, rir)];

test('subida limpia: 4x12 con RIR 2 confirmado sube de 20 a 22 kg', () => {
  prepara([['2026-12-29', top(20, 2)]]);
  assert.equal(evalSets(E, top(20, 2)).progress, true);
  const g = suggest(E);
  assert.equal(g.w, 22); assert.equal(g.tag, 'sube');
});

test('al límite: 4x12 con RIR 0 no sube, repite peso', () => {
  prepara([['2026-12-29', top(20, 0)]]);
  const ev = evalSets(E, top(20, 0));
  assert.equal(ev.top, true); assert.equal(ev.rirOk, false); assert.equal(ev.progress, false);
  const g = suggest(E);
  assert.equal(g.w, 20); assert.match(g.msg, /al límite/);
});

test('serie sin RIR no sube: 4x12 sin tocar el RIR repite peso', () => {
  const sets = [serieSinRir(20, 12), serieSinRir(20, 12), serieSinRir(20, 12), serieSinRir(20, 12)];
  prepara([['2026-12-29', sets]]);
  const ev = evalSets(E, sets);
  assert.equal(ev.rirMissing, true); assert.equal(ev.progress, false);
  const g = suggest(E);
  assert.equal(g.w, 20); assert.equal(g.tag, 'sin-rir'); assert.match(g.msg, /sin RIR apuntado/);
});

test('RIR antiguo sin confirmar (fabricado) tampoco sube', () => {
  const sets = top(20, 2).map(x => ({ ...x, rirExplicit: undefined }));
  prepara([['2026-12-29', sets]]);
  assert.equal(evalSets(E, sets).progress, false);
  assert.equal(suggest(E).tag, 'sin-rir');
});

test('una sola serie sin RIR bloquea la subida', () => {
  const sets = [serie(20, 12, 2), serie(20, 12, 2), serie(20, 12, 2), serieSinRir(20, 12)];
  prepara([['2026-12-29', sets]]);
  assert.equal(evalSets(E, sets).progress, false);
  assert.equal(suggest(E).w, 20);
});

test('peso bajado a mitad: no sube desde el peso alto, repite con el bajo', () => {
  const sets = [serie(20, 12, 2), serie(20, 12, 2), serie(18, 12, 2), serie(18, 12, 2)];
  prepara([['2026-12-29', sets]]);
  const ev = evalSets(E, sets);
  assert.equal(ev.weightOk, false); assert.equal(ev.progress, false);
  const g = suggest(E);
  assert.equal(g.w, 18); assert.equal(g.tag, 'peso-cambiado');
});

test('estancamiento a 3 intentos: baja un 10 % para reconstruir', () => {
  const floja = [serie(20, 10, 2), serie(20, 10, 2), serie(20, 9, 2), serie(20, 9, 2)];
  prepara([['2026-12-29', floja], ['2026-12-24', floja], ['2026-12-22', floja]]);
  assert.equal(attempts(E, state.hist), 3);
  const g = suggest(E);
  assert.equal(g.w, 18); assert.equal(g.tag, 'estanco');
});

test('attempts robusto: cambiar el peso de una serie no reinicia la cuenta', () => {
  const conUnaCambiada = [serie(22, 10, 2), serie(20, 10, 2), serie(20, 9, 2), serie(20, 9, 2)];
  const floja = [serie(20, 10, 2), serie(20, 10, 2), serie(20, 9, 2), serie(20, 9, 2)];
  prepara([['2026-12-29', conUnaCambiada], ['2026-12-24', floja], ['2026-12-22', floja]]);
  assert.equal(attempts(E, state.hist), 3);
});

test('vuelta tras 14 días: vuelve con un 10 % menos', () => {
  prepara([['2026-12-10', top(20, 2)]]); // 21 días antes del 31
  const g = suggest(E);
  assert.equal(g.w, 18); assert.equal(g.tag, 'vuelta'); assert.match(g.msg, /21 días/);
});

test('día rojo: mantiene peso aunque la última sesión diera para subir', () => {
  prepara([['2026-12-29', top(20, 2)]]);
  state.cur.mod = 'red';
  const g = suggest(E);
  assert.equal(g.w, 20); assert.match(g.msg, /Día flojo/);
});

test('día ámbar: mismo peso y RIR +1', () => {
  prepara([['2026-12-29', top(20, 2)]]);
  state.cur.mod = 'amber';
  const g = suggest(E);
  assert.equal(g.w, 20); assert.match(g.msg, /Día regular/);
});

test('validación de alimentos: rangos por 100 g', () => {
  const ok = { n: 'Atún', k: 116, p: 26, h: 0, g: 1, por: 80 };
  assert.equal(foodError(ok), '');
  assert.match(foodError({ ...ok, k: -5 }), /kcal/);
  assert.match(foodError({ ...ok, k: 901 }), /0 y 900/);
  assert.match(foodError({ ...ok, p: 101 }), /[Pp]roteína/);
  assert.match(foodError({ ...ok, p: -1 }), /[Pp]roteína/);
  assert.match(foodError({ ...ok, h: 101 }), /hidratos/);
  assert.match(foodError({ ...ok, g: 101 }), /grasa/);
  assert.match(foodError({ ...ok, por: 0 }), /ración/);
  assert.match(foodError({ ...ok, n: '  ' }), /nombre/);
  assert.match(foodError({ ...ok, k: NaN }), /kcal/);
});

test('escape: un nombre con HTML queda neutralizado', () => {
  assert.equal(esc('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(esc('a"b\'c&d'), 'a&quot;b&#39;c&amp;d');
});

test('regresión: sin botón oculto que fabrique el RIR y botones de 44 px', () => {
  assert.ok(!src.includes('aria-pressed="true"></button>'), 'sigue el botón oculto de RIR');
  assert.ok(!src.includes("div.innerHTML='<button data-rir="), 'sigue la inyección de RIR');
  assert.match(src, /\.rir button\{min-width:44px;min-height:44px/);
  assert.match(src, /o\.rirExplicit=true/);
});

test('regresión: nombres de alimentos escapados en Plato, lista, ideas y compra', () => {
  for (const patron of ['${f.n}', '${FOOD[id].n}', "' · '+f.note", 'data-fa="${f.id}"']) {
    assert.ok(!src.includes(patron), 'sin escapar: ' + patron);
  }
});
