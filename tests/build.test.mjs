// El index.html publicado tiene que ser exactamente lo que genera build.py.
// Si esta prueba falla: ejecuta `python3 build.py` y haz commit del resultado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('index.html coincide con src/ (build.py --check)', () => {
  const r = spawnSync('python3', ['build.py', '--check'], { cwd: raiz, encoding: 'utf8' });
  assert.equal(r.error, undefined, `no se pudo ejecutar python3: ${r.error}`);
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`.trim());
});
