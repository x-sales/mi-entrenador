// Pruebas de la lógica de progresión: cuándo sube el peso, cuándo lo repite y
// cuántas series toca cada día. Se ejecutan con `node --test tests/`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarApp, plano } from './harness.mjs';

const HOY = '2026-12-31';

// App limpia, con el día de hoy fijado para que las fechas de las pruebas sean estables.
function app() {
  const a = cargarApp();
  a.fija({ cur: { date: HOY, day: 'A' } });
  return a;
}

// Ejercicio real del plan: 4 series de 8–12, descanso 120 s (RIR objetivo 2), +2 kg.
function press(a) {
  return a.P.propuesto.days.A.ex.find((e) => e.id === 'pa1');
}

// Series hechas, todas al mismo peso.
function series(w, r, rir, n = 4) {
  return Array.from({ length: n }, () => ({ w, r, done: true, ...(rir === undefined ? {} : { rir }) }));
}

function sesion(sets, extra = {}) {
  return { day: 'A', ex: { pa1: sets }, ...extra };
}

function conHistorial(a, sesiones, { w = {}, plan = {}, deload } = {}) {
  const S = { ...a.estado().S, settings: { ...a.estado().S.settings, w }, plan, mig: { b9: 1 } };
  if (deload) S.deload = deload;
  a.fija({ S, SES: sesiones });
}

test('evalSets: todas las series al máximo con el RIR objetivo cuentan como progreso', () => {
  const a = app();
  assert.deepEqual(plano(a.evalSets(press(a), series(20, 12, 2))), {
    reps: [12, 12, 12, 12],
    avgR: 2,
    top: true,
    rirOk: true,
    progress: true,
  });
});

test('evalSets: llegar al máximo al límite (RIR 0) no cuenta como progreso', () => {
  const a = app();
  const r = plano(a.evalSets(press(a), series(20, 12, 0)));
  assert.equal(r.top, true);
  assert.equal(r.rirOk, false);
  assert.equal(r.progress, false);
});

test('evalSets: una serie menos del plan no cuenta como progreso', () => {
  const a = app();
  const r = plano(a.evalSets(press(a), series(20, 12, 2, 3)));
  assert.equal(r.top, false);
  assert.equal(r.progress, false);
});

test('evalSets: sin RIR apuntado se da por bueno el margen', () => {
  const a = app();
  const r = plano(a.evalSets(press(a), series(20, 12, undefined)));
  assert.equal(r.avgR, null);
  assert.equal(r.rirOk, true);
  assert.equal(r.progress, true);
});

test('rirT: 2 repeticiones de reserva con descanso largo y 1 con descanso corto', () => {
  const a = app();
  const dia = a.P.propuesto.days.A.ex;
  assert.equal(a.rirT(dia.find((e) => e.id === 'pa1')), 2); // 120 s
  assert.equal(a.rirT(dia.find((e) => e.id === 'pa5')), 1); // 60 s
});

test('roundLoad: solo propone pesos que se pueden montar con los discos', () => {
  const a = app();
  const S = { ...a.estado().S, settings: { ...a.estado().S.settings, mat: { handle: 2, bar: 6, discs: [1.25, 2.5, 5, 10] } } };
  a.fija({ S });
  const e = press(a); // mancuerna: mango de 2 kg, paso mínimo 2,5 kg (1,25 por lado)
  assert.equal(a.roundLoad(e, 10, 0), 9.5);
  assert.equal(a.roundLoad(e, 10, 1), 12);
  assert.equal(a.roundLoad(e, 10, -1), 9.5);
  assert.equal(a.roundLoad(e, 1, 1), 2); // nunca por debajo del mango
});

test('suggest: la primera vez usa el peso inicial configurado y el mínimo del rango', () => {
  const a = app();
  conHistorial(a, {}, { w: { pa1: 23 } });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 23);
  assert.equal(s.r, 8);
  assert.match(s.msg, /Primera vez/);
});

test('suggest: objetivo cumplido con margen, sube el peso', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 12, 2)) });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 22);
  assert.equal(s.r, 8);
  assert.equal(s.tag, 'sube');
  assert.match(s.msg, /sube a 22 kg/);
});

test('suggest: máximo al límite, repite el peso y pide margen', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 12, 0)) });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 20);
  assert.equal(s.r, 12);
  assert.match(s.msg, /al límite/);
});

test('suggest: repeticiones por debajo del mínimo, mantiene el peso', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 6, 3)) });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 20);
  assert.equal(s.r, 8);
  assert.match(s.msg, /^Mantén 20 kg/);
});

test('suggest: a medio camino, mismo peso y una repetición más', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 10, 2)) });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 20);
  assert.equal(s.r, 11);
  assert.match(s.msg, /intenta 11 reps/);
});

test('suggest: dos semanas sin hacerlo, vuelve un 10 % más ligero', () => {
  const a = app();
  conHistorial(a, { '2026-12-11': sesion(series(20, 10, 2)) });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 18);
  assert.equal(s.tag, 'vuelta');
  assert.match(s.msg, /20 días/);
});

test('suggest: tres sesiones sin subir, baja el peso para volver a construir', () => {
  const a = app();
  conHistorial(a, {
    '2026-12-18': sesion(series(20, 10, 2)),
    '2026-12-22': sesion(series(20, 10, 2)),
    '2026-12-26': sesion(series(20, 10, 2)),
  });
  assert.equal(a.attempts(press(a), ['2026-12-26', '2026-12-22', '2026-12-18']), 3);
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 18);
  assert.equal(s.tag, 'estanco');
  assert.match(s.msg, /3 sesiones sin subir/);
});

test('attempts: deja de contar en cuanto una sesión progresa', () => {
  const a = app();
  conHistorial(a, {
    '2026-12-18': sesion(series(20, 12, 2)), // progresó
    '2026-12-22': sesion(series(20, 10, 2)),
    '2026-12-26': sesion(series(20, 10, 2)),
  });
  assert.equal(a.attempts(press(a), ['2026-12-26', '2026-12-22', '2026-12-18']), 2);
});

test('suggest: en semana de descarga avisa y no cambia el peso', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 10, 2)) }, { deload: { from: HOY, last: HOY } });
  const s = plano(a.suggest(press(a)));
  assert.equal(a.modOf(HOY), 'deload');
  assert.equal(s.w, 20);
  assert.match(s.msg, /Semana de descarga/);
});

test('suggest: día flojo (semáforo rojo) avisa y deja una serie menos', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 10, 2)), [HOY]: { day: 'A', ready: 'red', ex: {} } });
  const s = plano(a.suggest(press(a)));
  assert.equal(a.modOf(HOY), 'red');
  assert.equal(a.setsFor(press(a), HOY), 3);
  assert.match(s.msg, /Día flojo/);
});

test('suggest: día regular (ámbar) avisa y pide una repetición de margen', () => {
  const a = app();
  conHistorial(a, { '2026-12-28': sesion(series(20, 10, 2)), [HOY]: { day: 'A', ready: 'amber', ex: {} } });
  assert.equal(a.modOf(HOY), 'amber');
  assert.match(plano(a.suggest(press(a))).msg, /Día regular/);
});

test('setsFor: la descarga y el día flojo recortan series; las series fijas no cambian', () => {
  const a = app();
  const dia = a.P.propuesto.days.A.ex;
  const abs = dia.find((e) => e.id === 'a6'); // ejercicio con series fijas (lab)
  assert.equal(a.setsFor(press(a), HOY), 4);
  assert.equal(a.setsFor(abs, HOY), 4);

  conHistorial(a, { [HOY]: { day: 'A', ready: 'red', ex: {} } });
  assert.equal(a.setsFor(press(a), HOY), 3);
  assert.equal(a.setsFor(abs, HOY), 4);

  conHistorial(a, {}, { deload: { from: HOY, last: HOY } });
  assert.equal(a.setsFor(press(a), HOY), 2);
  assert.equal(a.setsFor(abs, HOY), 4);
});

test('inDeload: dura siete días desde que empieza', () => {
  const a = app();
  assert.equal(a.inDeload(HOY), false);
  a.fija({ S: { ...a.estado().S, deload: { from: '2026-12-31', last: '2026-12-31' } } });
  assert.equal(a.inDeload('2026-12-31'), true);
  assert.equal(a.inDeload('2027-01-06'), true);
  assert.equal(a.inDeload('2027-01-07'), false);
});

// El aviso del día (descarga, día flojo, día regular) también tiene que salir en
// la primera sesión de un ejercicio, cuando todavía no hay historial.
test('suggest: primera sesión en semana de descarga avisa de la descarga', () => {
  const a = app();
  conHistorial(a, {}, { deload: { from: HOY, last: HOY } });
  const s = plano(a.suggest(press(a)));
  assert.equal(s.w, 20);
  assert.equal(s.r, 8);
  assert.match(s.msg, /Primera vez/);
  assert.match(s.msg, /Semana de descarga/);
});

test('suggest: primera sesión en día flojo avisa del día flojo', () => {
  const a = app();
  conHistorial(a, { [HOY]: { day: 'A', ready: 'red', ex: {} } });
  const s = plano(a.suggest(press(a)));
  assert.match(s.msg, /Primera vez/);
  assert.match(s.msg, /Día flojo/);
});

test('suggest: primera sesión en día regular avisa y sigue diciendo con qué peso empezar', () => {
  const a = app();
  conHistorial(a, { [HOY]: { day: 'A', ready: 'amber', ex: {} } });
  const s = plano(a.suggest(press(a)));
  assert.match(s.msg, /Día regular/);
  assert.match(s.msg, /20 kg/);
});

test('suggest: primera sesión en un día normal no añade ningún aviso', () => {
  const a = app();
  conHistorial(a, {});
  const s = plano(a.suggest(press(a)));
  assert.match(s.msg, /Primera vez/);
  assert.doesNotMatch(s.msg, /descarga|Día flojo|Día regular/);
});
