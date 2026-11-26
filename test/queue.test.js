import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LiteApi } from '../src/liteapi.js';

// Con la clave real (6 a la vez): el fondo usa como mucho 4 huecos y el calendario 5; las noches pedidas no esperan.
test('cola de LiteAPI: las noches pedidas no esperan detrás de las tareas de fondo ni del calendario', async () => {
  let open = 0, maxOpen = 0, release;
  const gate = new Promise((r) => (release = r));
  const started = [];
  const fetchImpl = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/data/hotels')) return Response.json({ data: [{ id: 'h1', name: 'Hotel', city: 'Madrid', country: 'es' }] });
    const body = opts.body ? JSON.parse(opts.body) : {};
    started.push(`${body.timeout}:${body.checkin}`);
    open++; maxOpen = Math.max(maxOpen, open);
    await gate;
    open--;
    return Response.json({ data: [] });
  };
  const live = new LiteApi({ key: 'prod_test', fetchImpl });
  const [hotel] = await live.hotels('Madrid');
  const bg = Array.from({ length: 6 }, (_, i) => live.quote({ itemId: hotel.id, checkIn: `2027-02-0${i + 1}`, checkOut: '2027-02-20', priority: 'background' }).catch(() => {}));
  const cal = live.nightlyPrices([hotel.id], '2027-03-01', 5);
  await new Promise((r) => setTimeout(r, 10));
  const first = live.nightlyPrices([hotel.id], '2027-04-10', 1, {}, null, { first: true });
  await new Promise((r) => setTimeout(r, 10));
  // 6 en curso como mucho; la noche pedida ya ha salido (con timeout de 3 s) aunque haya fondo y calendario esperando.
  assert.ok(maxOpen <= 6, String(maxOpen));
  assert.ok(started.includes('3:2027-04-10'), started.join(','));
  release();
  await Promise.all([...bg, cal, first]);
});
