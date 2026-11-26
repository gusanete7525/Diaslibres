import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { BookingStore } from '../src/store.js';
import { localCity } from '../src/liteapi.js';

test('/hoteles/<ciudad>: la búsqueda de la lista lleva la ciudad (no «varias ciudades») y el de vuelos no', async () => {
  const server = createApp({ store: new BookingStore(null), osm: null, live: null }).listen(0);
  await new Promise((r) => server.once('listening', r));
  try {
    const html = await fetch(`http://localhost:${server.address().port}/hoteles/lisboa`).then((r) => r.text());
    const inputs = html.match(/<input name="destination"[^>]*>/g);
    assert.equal(inputs.length, 3);
    assert.equal(inputs.filter((i) => i.includes('value="Lisboa"')).length, 2, inputs.join('\n'));
    assert.ok(!inputs.find((i) => i.includes('data-kind="airport"')).includes('value='));
    assert.ok(inputs.find((i) => i.includes('Escribe cualquier ciudad')).includes('value="Lisboa"'));
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});

test('ciudades de LiteAPI en el idioma de la página', () => {
  assert.equal(localCity('Lisbon', 'pt', 'es'), 'Lisboa');
  assert.equal(localCity('Seville', 'es', 'es'), 'Sevilla');
  assert.equal(localCity('Lisbon', 'pt', 'en'), 'Lisbon');
  assert.equal(localCity('London', 'gb', 'es'), 'Londres');
  assert.equal(localCity('Valencia', 've', 'es'), 'Valencia'); // otra Valencia (Venezuela): tal cual
  assert.equal(localCity('Pueblo Desconocido', 'es', 'es'), 'Pueblo Desconocido');
});
