// Pruebas de applyPlan: cómo el plan que edita el usuario sustituye al de fábrica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarApp, plano } from './harness.mjs';

function app() {
  return cargarApp();
}

function ids(lista) {
  return Array.from(lista, (e) => e.id);
}

// Plan guardado sin la migración pendiente, para probar solo lo que toca.
function conPlan(a, plan) {
  a.fija({ S: { ...a.estado().S, plan, mig: { b9: 1 } } });
  a.applyPlan();
}

test('sin plan guardado, los días son el plan de fábrica', () => {
  const a = app();
  assert.deepEqual(ids(a.P.propuesto.days.A.ex), ids(a.P0.propuesto.days.A.ex));
  assert.deepEqual(ids(a.P.propuesto.days.B.ex), ids(a.P0.propuesto.days.B.ex));
  assert.equal(a.P.propuesto.days.A.custom, false);
});

test('el plan guardado sustituye el día y lo marca como cambiado', () => {
  const a = app();
  const mio = [
    { id: 'pa2', n: 'Press inclinado con mancuernas', sets: 3, rMin: 10, rMax: 12, w: 18, u: 'kg/mancuerna', inc: 2, rest: 90 },
    { id: 'pa1', n: 'Press de banca con mancuernas', sets: 4, rMin: 8, rMax: 12, w: 20, u: 'kg/mancuerna', inc: 2, rest: 120 },
  ];
  conPlan(a, { propuesto: { A: mio } });
  assert.deepEqual(ids(a.P.propuesto.days.A.ex), ['pa2', 'pa1']);
  assert.equal(a.P.propuesto.days.A.custom, true);
  assert.deepEqual(ids(a.P.propuesto.days.B.ex), ids(a.P0.propuesto.days.B.ex));
});

test('las entradas inválidas del plan guardado se descartan', () => {
  const a = app();
  conPlan(a, { propuesto: { A: [{ id: 'pa2', n: 'Press inclinado con mancuernas' }, null, { n: 'sin id' }, { id: 'x' }] } });
  assert.deepEqual(ids(a.P.propuesto.days.A.ex), ['pa2']);
});

test('un plan que no es una lista deja el día de fábrica', () => {
  const a = app();
  conPlan(a, { propuesto: { A: null } });
  assert.deepEqual(ids(a.P.propuesto.days.A.ex), ids(a.P0.propuesto.days.A.ex));
  assert.equal(a.P.propuesto.days.A.custom, false);
});

test('una lista vacía deja el día sin ejercicios', () => {
  const a = app();
  conPlan(a, { propuesto: { A: [] } });
  assert.deepEqual(plano(a.P.propuesto.days.A.ex), []);
  assert.equal(a.P.propuesto.days.A.custom, true);
});

test('aplicar el plan no toca el plan de fábrica', () => {
  const a = app();
  conPlan(a, { propuesto: { A: [{ id: 'pa2', n: 'Press inclinado con mancuernas' }] } });
  assert.equal(a.P0.propuesto.days.A.ex.length, 9);
  assert.deepEqual(ids(a.P0.propuesto.days.A.ex), ['pa1', 'pa2', 'pa3', 'pa4', 'pa5', 'pa6', 'pa7', 'pa8', 'a6']);
});

test('aplicar el plan dos veces da el mismo resultado', () => {
  const a = app();
  const mio = [{ id: 'pa2', n: 'Press inclinado con mancuernas' }, { id: 'pa1', n: 'Press de banca con mancuernas' }];
  conPlan(a, { propuesto: { A: mio } });
  const primera = ids(a.P.propuesto.days.A.ex);
  a.applyPlan();
  assert.deepEqual(ids(a.P.propuesto.days.A.ex), primera);
});

test('la app trabaja sobre una copia: cambiar la app no cambia el plan guardado', () => {
  const a = app();
  conPlan(a, { propuesto: { A: [{ id: 'pa1', n: 'Press de banca con mancuernas', sets: 5 }] } });
  a.P.propuesto.days.A.ex[0].sets = 99;
  assert.equal(a.estado().S.plan.propuesto.A[0].sets, 5);
});

test('el plan de un programa no toca el del otro', () => {
  const a = app();
  conPlan(a, { actual: { B: [{ id: 'b1', n: 'Fondos de tríceps entre banco y silla' }] } });
  assert.deepEqual(ids(a.P.actual.days.B.ex), ['b1']);
  assert.equal(a.P.actual.days.B.custom, true);
  assert.deepEqual(ids(a.P.propuesto.days.B.ex), ids(a.P0.propuesto.days.B.ex));
  assert.equal(a.P.propuesto.days.B.custom, false);
});

test('migración: el plan viejo con sentadilla goblet (pb1) pasa a sentadilla búlgara (pb9) una sola vez', () => {
  const a = app();
  const viejo = [
    { id: 'pb1', n: 'Sentadilla goblet', sets: 4, rMin: 8, rMax: 12, w: 22, u: 'kg (1 mancuerna)', inc: 2, rest: 120 },
    { id: 'pb2', n: 'Peso muerto rumano con barra', sets: 4, rMin: 8, rMax: 12, w: 26, u: 'kg total', inc: 4, rest: 120 },
  ];
  a.fija({ S: { ...a.estado().S, plan: { propuesto: { B: viejo } }, mig: undefined } });
  a.applyPlan();
  assert.deepEqual(ids(a.P.propuesto.days.B.ex), ['pb9', 'pb2']);
  assert.deepEqual(plano(a.estado().S.mig), { b9: 1 });

  a.applyPlan();
  assert.deepEqual(ids(a.P.propuesto.days.B.ex), ['pb9', 'pb2']);
});

test('ALL recoge los ejercicios del plan guardado', () => {
  const a = app();
  conPlan(a, { propuesto: { A: [{ id: 'pa1', n: 'Press de banca con mancuernas', sets: 4 }] } });
  assert.ok(a.ALL.pa1);
  assert.equal(a.ALL.pa1.sets, 4);
  assert.equal(a.ALL.pa1, a.P.propuesto.days.A.ex[0]);
  assert.ok(a.ALL.pb9); // del plan de fábrica
  assert.ok(a.ALL.a6); // del plan de fábrica
});
