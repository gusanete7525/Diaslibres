import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { BookingStore } from '../src/store.js';
import { nearestStay, cheapestStay } from '../src/availability.js';

delete process.env.ANTHROPIC_API_KEY;
let server, base;
before(async () => {
  const app = createApp({ store: new BookingStore(null), osm: null, live: null });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());
const get = (p) => fetch(base + p).then((r) => r.json());

const cal = (pattern) => pattern.map((p, i) => ({ date: `2026-12-${String(10 + i).padStart(2, '0')}`, price: p, left: p > 0 ? 1 : 0, available: p > 0 }));

test('nearestStay elige la ventana libre más cercana al objetivo, no inventa días', () => {
  // 10-12 libres; 13-15 completos; 16-18 libres. Objetivo 13-12, 2 noches → 11-12 (distancia 2), no 10-11 ni 16-17 (distancia 3).
  const c = cal([100, 100, 100, 0, 0, 0, 200, 200, 200]);
  const n = nearestStay(c, 2, '2026-12-13');
  assert.equal(n.checkIn, '2026-12-11');
  assert.equal(n.total, 200);
  assert.equal(n.dist, 2);
  // Sin ventanas libres devuelve null.
  assert.equal(nearestStay(cal([0, 0, 0, 0]), 2, '2026-12-13'), null);
  // Empate de distancia: la más barata.
  const c2 = cal([50, 50, 0, 0, 90, 90]);
  const n2 = nearestStay(c2, 2, '2026-12-12');
  assert.equal(n2.checkIn, '2026-12-10');
  assert.equal(n2.total, 100);
});

test('cheapestStay sigue eligiendo la más barata', () => {
  const c = cal([300, 300, 100, 100]);
  const b = cheapestStay(c, 2);
  assert.equal(b.checkIn, '2026-12-12');
  assert.equal(b.total, 200);
});

test('/api/hotels con checkIn incluye requested y nearestStay reales por hotel', async () => {
  const data = await get('/api/hotels?destination=gandia&nights=2&checkIn=2026-12-18&days=30');
  assert.ok(data.requested);
  assert.equal(data.requested.checkIn, '2026-12-18');
  assert.equal(data.requested.checkOut, '2026-12-20');
  assert.equal(data.requested.nights, 2);
  assert.equal(typeof data.requested.freeHotels, 'number');
  for (const h of data.results) {
    if (!h.nearestStay) continue;
    // La ventana propuesta son días realmente libres del calendario.
    const i = h.calendar.findIndex((d) => d.date === h.nearestStay.checkIn);
    const slice = h.calendar.slice(i, i + 2);
    assert.equal(slice.length, 2);
    assert.ok(slice.every((d) => d.available));
    assert.equal(h.nearestStay.total, slice.reduce((s, d) => s + d.price, 0));
  }
});

test('/api/hotels sin checkIn no devuelve requested', async () => {
  const data = await get('/api/hotels?destination=gandia&days=14');
  assert.equal(data.requested, null);
});
