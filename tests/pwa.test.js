// Mejora 2 (PWA): manifest, service worker, temporizador y check-in opcional.
// Sin red ni navegador: se lee el código real del repo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(raiz, 'src/app.html'), 'utf8');
const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.webmanifest'), 'utf8'));

test('manifest válido e instalable', () => {
  assert.equal(manifest.name, 'Mi entrenador');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './index.html');
  assert.ok(manifest.icons.length >= 1);
  for (const i of manifest.icons) assert.ok(fs.existsSync(path.join(raiz, i.src)), i.src);
});
test('la app enlaza manifest e icono y registra el SW solo en https', () => {
  assert.match(app, /rel="manifest" href="manifest\.webmanifest"/);
  assert.match(app, /apple-touch-icon/);
  assert.match(app, /serviceWorker.*register\('sw\.js'\)/s);
  assert.match(app, /location\.protocol==='https:'/);
});
test('service worker cachea el shell y limpia versiones viejas', () => {
  for (const f of ['./index.html', './manifest.webmanifest', './icon.svg']) assert.ok(sw.includes(f), f);
  assert.match(sw, /mi-entrenador-v\d+/);
  assert.match(sw, /caches\.delete/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
});
test('sin código ni fuentes de terceros desde CDN', () => {
  for (const host of ['googleapis', 'gstatic', 'jsdelivr', 'unpkg', 'window.ZXing']) assert.ok(!app.includes(host), host);
});
test('temporizador: restLeft y restPhase del código real', () => {
  const m = app.match(/const restLeft=[\s\S]*?const restPhase=[^\n]*/);
  assert.ok(m, 'funciones del temporizador presentes');
  const { restLeft, restPhase } = eval(m[0] + ';({restLeft,restPhase})');
  assert.equal(restLeft(100000, 40000), 60000);
  assert.equal(restLeft(100000, 120000), 0);
  assert.equal(restPhase(100000, 40000), 'run');
  assert.equal(restPhase(100000, 90000), 'warn');
  assert.equal(restPhase(100000, 100000), 'done');
  assert.equal(restPhase(100000, 130000), 'done');
});
test('Wake Lock durante la sesión y aviso al volver', () => {
  assert.match(app, /navigator\.wakeLock\.request\('screen'\)/);
  assert.match(app, /visibilitychange/);
  assert.match(app, /showNotification\('Descanso terminado'/);
  assert.match(app, /scheduleBeeps/);
});
test('check-in opcional y posterior a la primera serie', () => {
  assert.match(app, /anyDone\(s\)\)top\+=checkinHTML\(\)/);
  assert.ok(!app.includes("s.ready='ok'"), 'marcar serie no finge check-in');
  assert.match(app, /Check-in opcional/);
  assert.ok(!app.includes('Analizar y empezar'));
});
test('mejora 1 sigue presente', () => {
  assert.match(app, /rirExplicit/);
});
