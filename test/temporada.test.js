import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { BookingStore } from '../src/store.js';
import { seasonalPage } from '../src/seo.js';
import { AvailabilityError } from '../src/liteapi.js';

async function local(t, live = null) {
  const app = createApp({ store: new BookingStore(null), osm: null, live, reconcileEveryMs: 0 });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  return 'http://127.0.0.1:' + server.address().port;
}

test('Año Nuevo y Reyes usan fechas editables futuras al cambiar el año', () => {
  assert.deepEqual(seasonalPage('ano-nuevo', '2026-12-13').stay, { arrival: '2026-12-31', departure: '2027-01-02' });
  assert.equal(seasonalPage('ano-nuevo', '2027-01-01').stay.arrival, '2027-01-01');
  assert.equal(seasonalPage('reyes', '2027-01-02').stay.arrival, '2027-01-05');
  assert.equal(seasonalPage('reyes', '2027-01-06').stay.arrival, '2028-01-05');
});

test('landings indexables con enlaces internos, canonical propio y sin ofertas fijas', async t => {
  const base = await local(t);
  const html = path => fetch(base + path).then(r => r.text());
  const hub = await html('/escapadas');
  const index = await html('/sitemap.xml');
  const map = await html(new URL(index.match(/<loc>([^<]+)<\/loc>/)[1]).pathname);
  for (const [path, name] of [['/ano-nuevo', 'Año Nuevo'], ['/reyes', 'Reyes']]) {
    const body = await html(path);
    assert.ok(hub.includes('href="' + path + '"'));
    assert.ok(map.includes(path + '</loc>'));
    assert.ok(body.includes('data-hub="' + path.slice(1) + '"'));
    assert.ok(body.includes('<h1>Hoteles para ' + name));
    assert.ok(body.includes('<title>Hoteles para ' + name));
    assert.ok(body.match(/rel="canonical" href="([^"]+)"/)[1].endsWith(path));
    assert.doesNotMatch(body, /"@type":"Offer"|content="noindex/);
    assert.ok(JSON.parse(body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]));
  }
});
