import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// El calendario del navegador pide primero las noches de la búsqueda y luego el resto, sin repetir días.
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const body = src.match(/function priceChunks\([\s\S]*?\r?\n}\r?\n/)[0];
const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const priceChunks = new Function('diffDays', `${body}; return priceChunks;`)(diffDays);

test('precios: primero las noches pedidas y después el resto del calendario, sin huecos ni repetidos', () => {
  const chunks = priceChunks('2026-11-26', 30, '2026-12-11', 2);
  assert.deepEqual(chunks[0], { off: 15, len: 2, first: true });
  const days = chunks.flatMap((c) => Array.from({ length: c.len }, (_, i) => c.off + i)).sort((a, b) => a - b);
  assert.deepEqual(days, Array.from({ length: 30 }, (_, i) => i));
  assert.ok(chunks.every((c) => c.len >= 1 && c.len <= 7));
  // Sin fecha: los 2 primeros días primero.
  assert.deepEqual(priceChunks('2026-11-26', 30, '', 3)[0], { off: 0, len: 2, first: true });
  // Fecha fuera del calendario: igual que sin fecha.
  assert.deepEqual(priceChunks('2026-11-26', 30, '2027-03-01', 3)[0], { off: 0, len: 2, first: true });
  // Estancia que se sale del calendario: hasta el último día.
  assert.deepEqual(priceChunks('2026-11-26', 30, '2026-12-24', 5)[0], { off: 28, len: 2, first: true });
});
