// Mejora 3 (puente de salud): ingesta de sueño/pulso desde el Atajo de iOS.
// Extrae parseHealthParams/parseHealthText reales de src/app.html.
// Ejecutar: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.html'), 'utf8');
const start = src.indexOf('function parseHealthParams');
const end = src.indexOf('\nfunction applyHealth');
assert.ok(start > 0 && end > start, 'bloque del puente de salud no encontrado');
const sandbox = { console, URLSearchParams };
vm.createContext(sandbox);
vm.runInContext(src.slice(start, end) + '\n;globalThis.__api={parseHealthParams,parseHealthText};', sandbox);
const { parseHealthParams, parseHealthText } = sandbox.__api;
const HOY = '2027-01-01';
const q = s => new URLSearchParams(s);

test('válido: sueño y pulso de hoy entran con origen reloj', () => {
  const h = parseHealthParams(q('sueno=7.4&pulso=54&fecha=2027-01-01'), HOY);
  assert.equal(h.ok, true);
  assert.equal(h.sleep, 7.4);
  assert.equal(h.hr, 54);
  assert.equal(h.src, 'reloj');
  assert.equal(h.errors.length, 0);
});

test('válido con coma decimal y solo sueño (pulso ausente no se inventa)', () => {
  const h = parseHealthParams(q('sueno=6,5&fecha=2027-01-01'), HOY);
  assert.equal(h.ok, true);
  assert.equal(h.sleep, 6.5);
  assert.equal(h.hr, null);
});

test('fuera de rango: sueño imposible y pulso imposible no entran', () => {
  const h = parseHealthParams(q('sueno=25&pulso=300&fecha=2027-01-01'), HOY);
  assert.equal(h.ok, false);
  assert.equal(h.sleep, null);
  assert.equal(h.hr, null);
  assert.equal(h.errors.length, 2);
});

test('fecha vieja: el dato de ayer no se presenta como de hoy', () => {
  const h = parseHealthParams(q('sueno=7.4&pulso=54&fecha=2026-12-31'), HOY);
  assert.equal(h.ok, false);
  assert.match(h.errors[0], /no de hoy/);
});

test('ausente: sin parámetros no hay dato ni error fabricado', () => {
  assert.equal(parseHealthParams(q(''), HOY), null);
  assert.equal(parseHealthParams(q('fecha=2027-01-01'), HOY), null);
});

test('texto del portapapeles del Atajo se parsea igual que la URL', () => {
  const h = parseHealthText('sueno=7.4 pulso=54 fecha=2027-01-01', HOY);
  assert.equal(h.ok, true);
  assert.equal(h.sleep, 7.4);
  assert.equal(h.hr, 54);
  assert.equal(parseHealthText('sin datos', HOY), null);
});

test('la app guarda origen y fecha, y limpia los parámetros de la URL', () => {
  assert.match(src, /o\.src=\(meta&&meta\.src\)\|\|'manual'/);
  assert.match(src, /readySrc='reloj'/);
  assert.match(src, /history\.replaceState/);
  assert.match(src, /del reloj, '\+dm\(date\)/);
  assert.match(src, /data-healthpaste/);
});
